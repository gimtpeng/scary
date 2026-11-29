import base64
import pathlib
import re
import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(
    page_title="LUCID CHECK — 3D Psychological Horror",
    page_icon="👁️",
    layout="wide",
    initial_sidebar_state="collapsed",
)

# Remove default Streamlit padding/header so the 3D game fills the viewport cleanly
st.markdown(
    """
    <style>
      #MainMenu, header, footer { visibility: hidden; height: 0; }
      .block-container {
        padding: 0 !important;
        margin: 0 !important;
        max-width: 100% !important;
      }
      iframe {
        display: block;
        width: 100vw !important;
        height: 100vh !important;
        border: none !important;
      }
    </style>
    """,
    unsafe_allow_html=True,
)


def build_bundled_game_html() -> str:
    root = pathlib.Path(__file__).resolve().parent
    html = (root / "index.html").read_text(encoding="utf-8")
    css = (root / "styles.css").read_text(encoding="utf-8")

    # Inline stylesheet (supports optional ?v=... cache-busting query string)
    html = re.sub(
        r'<link\s+rel="stylesheet"\s+href="\./styles\.css(?:\?[^"]*)?"\s*/?>',
        f"<style>\n{css}\n</style>",
        html,
    )

    # Concatenate local ES modules in dependency order
    module_order = [
        "src/i18n.js",
        "src/audio.js",
        "src/minigame.js",
        "src/entities.js",
        "src/world.js",
        "src/gameState.js",
        "src/main.js",
    ]
    bundled_parts = [
        'import * as THREE from "https://unpkg.com/three@0.170.0/build/three.module.js";'
    ]
    for rel_path in module_order:
        code = (root / rel_path).read_text(encoding="utf-8")
        # Remove local & three imports (we import THREE once at the top)
        code = re.sub(r'^\s*import\s+.*?from\s+["\'][^"\']+["\'];?\s*$', "", code, flags=re.M)
        # Strip export keywords so all classes/functions share module scope cleanly
        code = re.sub(r"^\s*export\s+", "", code, flags=re.M)
        bundled_parts.append(f"// --- {rel_path} ---\n{code}")

    bundled_js = "\n\n".join(bundled_parts)

    # Ensure LucidCheckApp boots even if DOMContentLoaded already fired inside iframe
    bundled_js = bundled_js.replace(
        'window.addEventListener("DOMContentLoaded", () => {\n  new LucidCheckApp();\n});',
        'if (document.readyState === "loading") {\n'
        '  window.addEventListener("DOMContentLoaded", () => new LucidCheckApp());\n'
        '} else {\n'
        '  new LucidCheckApp();\n'
        '}',
    )

    # Inline image assets as base64 data URIs
    for asset_name in ["ghost_face.jpg", "ghost_body.jpg", "jumpscare_face.jpg"]:
        asset_path = root / "assets" / asset_name
        if asset_path.exists():
            b64 = base64.b64encode(asset_path.read_bytes()).decode("ascii")
            data_uri = f"data:image/jpeg;base64,{b64}"
            bundled_js = bundled_js.replace(f"./assets/{asset_name}", data_uri)

    # Replace external module script tag (supports optional ?v=... query string)
    html = re.sub(
        r'<script\s+type="module"\s+src="\./src/main\.js(?:\?[^"]*)?"></script>',
        lambda _: f'<script type="module">\n{bundled_js}\n</script>',
        html,
    )
    return html


game_html = build_bundled_game_html()
components.html(game_html, height=900, scrolling=False)

