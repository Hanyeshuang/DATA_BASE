import json
from abc import ABC, abstractmethod
from typing import AsyncGenerator
import httpx
from app.models import AIConfig


class BaseLLMProvider(ABC):
    """Abstract base for LLM providers."""

    def __init__(self, config: AIConfig):
        self.config = config

    @abstractmethod
    async def chat(self, messages: list[dict], context: str = "") -> str:
        ...

    @abstractmethod
    async def chat_stream(self, messages: list[dict], context: str = "") -> AsyncGenerator[str, None]:
        ...


class OllamaProvider(BaseLLMProvider):
    async def chat(self, messages: list[dict], context: str = "") -> str:
        async with httpx.AsyncClient(timeout=60.0) as client:
            system_msg = {
                "role": "system",
                "content": f"You are a personal knowledge assistant. Use this context to help answer: {context}"
            }
            payload = {
                "model": self.config.model_name,
                "messages": [system_msg] + messages,
                "stream": False,
            }
            resp = await client.post(
                f"{self.config.api_url}/api/chat",
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()
            return data["message"]["content"]

    async def chat_stream(self, messages: list[dict], context: str = "") -> AsyncGenerator[str, None]:
        async with httpx.AsyncClient(timeout=120.0) as client:
            system_msg = {
                "role": "system",
                "content": f"You are a personal knowledge assistant. Use this context to help answer: {context}"
            }
            payload = {
                "model": self.config.model_name,
                "messages": [system_msg] + messages,
                "stream": True,
            }
            async with client.stream(
                "POST",
                f"{self.config.api_url}/api/chat",
                json=payload,
            ) as resp:
                resp.raise_for_status()
                async for line in resp.aiter_lines():
                    if line.startswith("data: "):
                        try:
                            chunk = json.loads(line[6:])
                            if "message" in chunk and "content" in chunk["message"]:
                                yield chunk["message"]["content"]
                        except json.JSONDecodeError:
                            continue


class OpenAICompatibleProvider(BaseLLMProvider):
    """Provider for DeepSeek, Qwen, MiMo and other OpenAI-compatible APIs."""

    async def chat(self, messages: list[dict], context: str = "") -> str:
        headers = {
            "Authorization": f"Bearer {self.config.api_key}",
            "Content-Type": "application/json",
        }
        system_msg = {
            "role": "system",
            "content": f"You are a personal knowledge assistant. Use this context to help answer questions about the user's personal media library: {context}"
        }
        payload = {
            "model": self.config.model_name,
            "messages": [system_msg] + messages,
            "stream": False,
        }
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                f"{self.config.api_url}/v1/chat/completions",
                headers=headers,
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()
            return data["choices"][0]["message"]["content"]

    async def chat_stream(self, messages: list[dict], context: str = "") -> AsyncGenerator[str, None]:
        headers = {
            "Authorization": f"Bearer {self.config.api_key}",
            "Content-Type": "application/json",
        }
        system_msg = {
            "role": "system",
            "content": f"You are a personal knowledge assistant. Use this context: {context}"
        }
        payload = {
            "model": self.config.model_name,
            "messages": [system_msg] + messages,
            "stream": True,
        }
        async with httpx.AsyncClient(timeout=120.0) as client:
            async with client.stream(
                "POST",
                f"{self.config.api_url}/v1/chat/completions",
                headers=headers,
                json=payload,
            ) as resp:
                resp.raise_for_status()
                async for line in resp.aiter_lines():
                    if line.startswith("data: "):
                        data_str = line[6:]
                        if data_str.strip() == "[DONE]":
                            break
                        try:
                            chunk = json.loads(data_str)
                            delta = chunk.get("choices", [{}])[0].get("delta", {})
                            if "content" in delta:
                                yield delta["content"]
                        except json.JSONDecodeError:
                            continue


def get_provider(config: AIConfig) -> BaseLLMProvider:
    """Factory function to create the appropriate provider instance."""
    if config.provider == "ollama":
        return OllamaProvider(config)
    # deepseek, qwen, mimo, custom all use OpenAI-compatible API
    return OpenAICompatibleProvider(config)
