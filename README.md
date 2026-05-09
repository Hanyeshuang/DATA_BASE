# 个人全息资料库 (Personal Multimedia Knowledge Base)

全栈多媒体知识管理系统 —— 集中储存、检索、管理和可视化所有个人数字资料。

## 功能概览

- **多媒体文件管理** — 支持图片、视频、音频、文档等格式，拖拽上传，一键存入数据库
- **统一智能搜索** — 基于 PostgreSQL 全文检索，支持文件名、标签、内容搜索，响应 ≤500ms
- **自动智能分类** — 上传后自动识别并建议分类（学习资料/百科/人文/历史/地理/新闻），支持自定义分类
- **AI 助手** — 可插拔 LLM 集成，支持 Ollama / DeepSeek / 通义千问 / 小米 MiMo / OpenAI 兼容 API
- **数据可视化仪表盘** — ECharts 图表展示文件类型分布、上传趋势、分类占用

## 技术栈

| 层 | 技术 |
|------|------|
| 前端 | React 18 + TypeScript + Vite + Tailwind CSS + Anime.js |
| 状态管理 | Zustand |
| 图表 | ECharts |
| 后端 | Python FastAPI + SQLAlchemy 2.0 (async) |
| 数据库 | PostgreSQL 16 (全文检索 tsvector) |
| 存储 | 本地文件系统 (可替换为 MinIO/OSS) |
| 部署 | Docker Compose |

## 快速开始

### 前置要求

- Docker & Docker Compose
- 或本地安装 Python 3.11+ / Node.js 20+ / PostgreSQL 16+

### 方式一：Docker Compose（推荐）

```bash
# 启动所有服务（PostgreSQL + 后端 + 前端）
docker compose up -d

# 前端访问: http://localhost:3000
# 后端 API: http://localhost:8000
# API 文档: http://localhost:8000/docs
```

### 方式二：本地开发

**1. 数据库**

```bash
# 启动 PostgreSQL（或使用 docker compose up db）
docker compose up -d db
```

**2. 后端**

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env      # 编辑数据库连接信息
uvicorn app.main:app --reload --port 8000
```

**3. 前端**

```bash
cd frontend
npm install
npm run dev               # 启动开发服务器 http://localhost:5173
```

## 配置 AI 助手

1. 启动应用后，进入「设置」页面
2. 点击「添加配置」，选择 LLM 提供商：
   - **Ollama** — 本地运行，默认 `http://localhost:11434`，模型如 `llama3`
   - **DeepSeek** — `https://api.deepseek.com`，需 API Key
   - **通义千问** — `https://dashscope.aliyuncs.com/compatible-mode`，需 API Key
   - **小米 MiMo** — `https://api.xiaomi.com/v1`，需 API Key
   - **自定义** — 任何 OpenAI 兼容接口
3. 填写 API 地址、密钥、模型名称后点击「激活」
4. 点击右下角 AI 图标打开聊天窗口，即可对话

## 数据库 Schema

```
categories
├── id (PK), name, slug, icon, is_system, created_at

files
├── id (PK), original_name, stored_name, file_type, mime_type
├── file_size, extension, category_id (FK), tags[], description
├── ai_keywords[], content_text, search_vector (tsvector)
├── created_at, updated_at
└── GIN index on search_vector

ai_configs
├── id (PK), provider, name, api_url, api_key
├── model_name, is_active, created_at, updated_at
```

## 文件存储

默认使用本地文件系统，上传目录为 `backend/uploads/`。文件按分类存储在子目录中：

```
uploads/
├── study/          # 学习资料
├── encyclopedia/   # 百科知识
├── humanities/     # 人文资料
├── history/        # 历史数据
├── geography/      # 地理地图
├── news/           # 新闻资料
└── uncategorized/  # 未分类
```

文件以 UUID 重命名存储，原始文件名及元数据保存在数据库中。

## API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/files/upload | 上传文件（支持批量） |
| GET | /api/files | 文件列表（分页+筛选） |
| GET | /api/files/{id} | 文件详情 |
| PUT | /api/files/{id} | 更新文件元数据 |
| DELETE | /api/files/{id} | 删除文件 |
| GET | /api/files/{id}/download | 下载文件 |
| GET | /api/search?q= | 全文搜索 |
| GET | /api/categories | 分类列表 |
| POST | /api/categories | 创建分类 |
| GET | /api/stats/overview | 统计概览 |
| GET | /api/stats/trends | 上传趋势 |
| POST | /api/ai/chat | AI 对话 |
| GET/POST | /api/ai/configs | AI 配置管理 |

完整 API 文档请访问 `http://localhost:8000/docs`（Swagger UI）。

## 分类识别逻辑

系统内置基于关键词匹配的规则分类器。匹配规则：

- **学习资料**: 课程/course/讲义/笔记/课件/教材/tutorial 等
- **百科知识**: 百科/wiki/词典/dictionary/知识库 等
- **人文资料**: 文学/philosophy/艺术/音乐/诗歌 等
- **历史数据**: 历史/朝代/考古/文明/archive 等
- **地理地图**: 地图/GPS/经纬/地形/climate 等
- **新闻资料**: 新闻/news/报道/社论/头条 等

分类器使用可插拔接口设计，预留 ML 模型替换能力（参见 `backend/app/services/classification.py` 中的 `BaseClassifier`）。

## 项目结构

```
ssh/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI 入口
│   │   ├── config.py            # 配置
│   │   ├── database.py          # 数据库连接
│   │   ├── models.py            # SQLAlchemy 模型
│   │   ├── schemas.py           # Pydantic schemas
│   │   ├── routers/             # API 路由
│   │   ├── services/            # 业务逻辑
│   │   └── utils/               # 工具函数
│   ├── uploads/                 # 本地文件存储
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/          # React 组件
│   │   ├── pages/               # 页面
│   │   ├── services/            # API 调用
│   │   ├── store/               # Zustand 状态
│   │   ├── hooks/               # 自定义 hooks
│   │   └── types/               # TypeScript 类型
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```
