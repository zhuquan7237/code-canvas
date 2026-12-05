"""Generate Android-first Chinese and English landing pages from one template."""
import json
from pathlib import Path
from string import Template

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'web/site'
r = json.loads((SITE / 'release.json').read_text())
version, repo = r['version'], r['repository']
apk = f'{repo}/releases/download/v{version}/code-canvas-{version}.apk'
release = f'{repo}/releases/tag/v{version}'
template = Template((ROOT/'scripts/site/landing.html').read_text())
texts = {
 'zh': dict(lang='zh-CN', title='代码画布 · Android', brand='代码画布', skip='跳到主要内容', navigation='主要导航', swap='English', altlang='en', badge='本地代码工作台', headline='代码有了，效果呢？', description='把 AI 对话里的代码或手机里的文件带进来。先预览，再改动，最后导出。文件和草稿留在本机，无需登录。', navflow='使用流程', navdemo='看安卓演示', navshort='安卓演示', download='下载安卓 APK', compat='Android '+r['min_android']+' 及以上', resources='资源链接', releases='发布说明', footer='本地优先 · 开源'),
 'en': dict(lang='en', title='Code Canvas for Android', brand='Code Canvas', skip='Skip to content', navigation='Main navigation', swap='简体中文', altlang='zh-CN', badge='LOCAL-FIRST CODE WORKSPACE', headline='See what your code makes.', description='Paste a snippet from an AI chat or bring in a file from your phone. Preview it, make a change, and export a copy. Your work stays on your device, with no account required.', navflow='Workflow', navdemo='Watch the Android demo', navshort='Demo', download='Download Android APK', compat='Android '+r['min_android']+' or later', resources='Resources', releases='Release notes', footer='Local-first · Open source'),
}
for lang, t in texts.items():
    base = '..' if lang == 'en' else '.'
    parts = {}
    for key in ('stage','demo','workflow','capabilities','browser','metadata'):
        path = ROOT/f'scripts/site/{key}-{lang}.html'
        parts[key] = Template(path.read_text()).substitute(base=base,repo=repo,version=version,apk=apk,canonical=r['canonical']) if path.exists() else ''
    path = SITE/('en/index.html' if lang=='en' else 'index.html')
    path.write_text(template.substitute(**t, **parts, base=base, repo=repo, version=version, apk=apk, release=release, revision='20261206-coast1', alternate='../' if lang=='en' else './en/', canonical=r['canonical']+('en/' if lang=='en' else '')),encoding='utf-8')
