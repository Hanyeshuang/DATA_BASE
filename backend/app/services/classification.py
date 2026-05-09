import re
from app.schemas import ClassificationSuggestion

# Predefined system categories with keyword rules
CATEGORY_RULES: list[tuple[str, str, list[str]]] = [
    ("学习资料", "study", [
        "课程", "course", "讲义", "笔记", "课件", "教材", "tutorial",
        "学习", "study", "lecture", "作业", "homework", "考试", "exam",
        "习题", "exercise", "论文", "paper", "syllabus", "复习", "课程表",
        "毕业论文", "thesis", "教科书", "textbook",
    ]),
    ("百科知识", "encyclopedia", [
        "百科", "wiki", "encyclopedia", "词典", "dictionary",
        "知识库", "knowledge", "手册", "handbook", "指南", "guide",
        "参考", "reference", "术语", "glossary",
    ]),
    ("人文资料", "humanities", [
        "文学", "literature", "哲学", "philosophy", "艺术", "art",
        "音乐", "music", "诗歌", "poetry", "小说", "novel",
        "绘画", "painting", "雕塑", "sculpture", "戏剧", "drama",
        "电影", "film", "文化", "culture", "宗教", "religion",
    ]),
    ("历史数据", "history", [
        "历史", "history", "朝代", "dynasty", "考古", "archaeology",
        "古代", "ancient", "近代", "modern", "战争", "war",
        "革命", "revolution", "文明", "civilization", "编年",
        "年表", "chronology", "史料", "档案", "archive",
    ]),
    ("地理地图", "geography", [
        "地图", "map", "地理", "geography", "GPS", "坐标",
        "经纬", "latitude", "longitude", "地形", "terrain",
        "气候", "climate", "地质", "geology", "海洋", "ocean",
        "城市", "city", "国家", "country", "区域", "region",
        "卫星", "satellite", "导航", "navigation",
    ]),
    ("新闻资料", "news", [
        "新闻", "news", "报道", "report", "时事", "current",
        "报纸", "newspaper", "杂志", "magazine", "头条", "headline",
        "采访", "interview", "媒体", "media", "通讯", "press",
        "社论", "editorial", "快讯", "bulletin",
    ]),
]

# At runtime, this dict is populated with actual DB category IDs
_category_id_map: dict[str, int] = {}


def set_category_map(cat_map: dict[str, int]):
    """Called after DB init to populate category ID lookup."""
    global _category_id_map
    _category_id_map = cat_map


def classify_file(filename: str, content_text: str = "") -> ClassificationSuggestion:
    """Rule-based file classification. Returns best match with confidence score."""
    combined = f"{filename} {content_text}".lower()
    best_slug = ""
    best_score = 0.0

    for name, slug, keywords in CATEGORY_RULES:
        score = 0.0
        for kw in keywords:
            # Case-insensitive keyword matching
            matches = len(re.findall(re.escape(kw), combined, re.IGNORECASE))
            if matches > 0:
                # More specific keywords (longer) give higher weight
                score += matches * (1.0 + len(kw) * 0.1)

        # Normalize score relative to number of keywords
        norm_score = score / len(keywords)
        if norm_score > best_score:
            best_score = norm_score
            best_slug = slug

    if best_score < 0.05 or best_slug not in _category_id_map:
        return ClassificationSuggestion()

    return ClassificationSuggestion(
        category_id=_category_id_map[best_slug],
        category_name=best_slug,
        confidence=min(best_score, 1.0),
    )


class BaseClassifier:
    """Abstract base for future ML-based classifiers."""

    async def classify(self, filename: str, content_text: str = "") -> ClassificationSuggestion:
        raise NotImplementedError
