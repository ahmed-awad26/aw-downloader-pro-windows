"""Settings router"""
from fastapi import APIRouter
from core.config import cfg

router = APIRouter()

@router.get("")
async def get_settings():
    return cfg.to_dict()

@router.post("")
async def update_settings(data: dict):
    for k, v in data.items():
        if hasattr(cfg, k):
            # Cast to correct type
            current = getattr(cfg, k)
            if isinstance(current, bool):
                setattr(cfg, k, bool(v) if not isinstance(v, bool) else v)
            elif isinstance(current, int):
                try: setattr(cfg, k, int(v))
                except: pass
            else:
                setattr(cfg, k, v)
    cfg.save()
    return {"saved": True, "settings": cfg.to_dict()}

@router.post("/reset")
async def reset_settings():
    from core.config import Config
    new = Config()
    new.download_root = cfg.download_root  # preserve root
    new.web_port = cfg.web_port
    for k, v in new.to_dict().items():
        setattr(cfg, k, v)
    cfg.save()
    return {"reset": True, "settings": cfg.to_dict()}
