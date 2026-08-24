from app.services.language_service import language_service, LanguageType


class LanguageAgent:
    """Agent responsible for language identification and localization guidance."""

    def process(self, query: str, user_preference: str = None) -> LanguageType:
        if user_preference and user_preference.lower() in ["hi", "hindi"]:
            return "hi"
        if user_preference and user_preference.lower() in ["hinglish"]:
            return "hinglish"
        if user_preference and user_preference.lower() in ["en", "english"]:
            return "en"

        return language_service.detect_language(query)


language_agent = LanguageAgent()
