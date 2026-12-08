import requests
import json
import subprocess
import sys
import os
import warnings
warnings.filterwarnings('ignore')

os.environ['HTTP_PROXY'] = ''
os.environ['HTTPS_PROXY'] = ''
os.environ['http_proxy'] = ''
os.environ['https_proxy'] = ''

proxies = {'http': None, 'https': None}
download_dir = os.path.join(os.path.dirname(__file__), 'whl_cache')

def find_compatible_wheel(package_name):
    print(f"  查找 {package_name} (兼容Python 3.8)...")
    r = requests.get(f'https://pypi.org/pypi/{package_name}/json', verify=False, proxies=proxies)
    data = json.loads(r.content)
    
    candidates = []
    for ver, files in data['releases'].items():
        for f in files:
            fn = f['filename']
            requires_python = f.get('requires_python') or ''
            if fn.endswith('.whl') and 'cp38' in fn and 'win_amd64' in fn:
                if '>=3.10' in requires_python or '>=3.11' in requires_python or '>=3.12' in requires_python:
                    continue
                candidates.append((ver, f['url'], fn))
    
    candidates.sort(key=lambda x: x[0], reverse=True)
    
    if candidates:
        ver, url, fn = candidates[0]
        print(f"  找到: {package_name} {ver}")
        path = os.path.join(download_dir, fn)
        if not os.path.exists(path):
            print(f"  下载: {fn}...")
            r = requests.get(url, verify=False, proxies=proxies)
            with open(path, 'wb') as f:
                f.write(r.content)
            print(f"  完成: {len(r.content)} bytes")
        return path
    
    print(f"  未找到兼容版本")
    return None

path = find_compatible_wheel('PyMuPDF')
if path:
    result = subprocess.run(
        [sys.executable, '-m', 'pip', 'install', path, '--no-deps'],
        capture_output=True, text=True
    )
    if result.returncode == 0:
        print("安装成功!")
    else:
        print(f"安装失败: {result.stderr[:200]}")

try:
    import fitz
    print(f"PyMuPDF {fitz.__version__} OK!")
except ImportError as e:
    print(f"导入失败: {e}")
