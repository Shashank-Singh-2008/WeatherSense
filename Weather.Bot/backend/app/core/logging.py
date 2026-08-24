import logging
import sys
from app.core.config import settings

def setup_logging() -> logging.Logger:
    """Configures structured application logging."""
    logger = logging.getLogger("weathergpt")
    
    if logger.hasHandlers():
        return logger
        
    level = logging.DEBUG if settings.DEBUG else logging.INFO
    logger.setLevel(level)
    
    formatter = logging.Formatter(
        fmt="[%(asctime)s] [%(levelname)s] [%(name)s:%(module)s:%(lineno)d] %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S"
    )
    
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(level)
    console_handler.setFormatter(formatter)
    
    logger.addHandler(console_handler)
    return logger

logger = setup_logging()
