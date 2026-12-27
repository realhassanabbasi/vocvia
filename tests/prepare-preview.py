"""Prepare an isolated, same-origin browser test without modifying the site."""
from pathlib import Path
import shutil
import tempfile

root = Path(__file__).resolve().parent.parent
dest = Path(tempfile.mkdtemp(prefix="vocvia-test-"))
shutil.copytree(root / "public", dest, dirs_exist_ok=True)
shutil.copy(root / "tests/browser.html", dest / "browser.html")
s=(dest / "index.html").read_text()
s=s.replace('<head>', '''<head><script>
const fake=new Map([['vocvia-saved','["Wireframe"]']]);
Object.defineProperty(window,"localStorage",{value:{getItem:k=>fake.get(k)??null,setItem:(k,v)=>fake.set(k,v)}});
let once=true;const realFetch=window.fetch;
window.fetch=(url,opt)=>{if(once&&url.includes('catalogue-1.bin')){once=false;return Promise.resolve(new Response('',{status:503}))}return realFetch(url,opt)}
</script>''')
(dest / "fixture12.html").write_text(s)
print(dest)
