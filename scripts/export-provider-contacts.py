import os,collections,sqlite3,re,argparse,json,subprocess,urllib.parse as up
from pathlib import Path
os.umask(0o077)
parser=argparse.ArgumentParser(description="Export published company mailboxes for private hosting only")
parser.add_argument("database",type=Path)
parser.add_argument("output",type=Path)
args=parser.parse_args()
target=args.output.resolve()
if any((p/'.git').exists() or p==Path(__file__).resolve().parents[1] for p in target.parents):
 parser.error("Choose a private location outside the repository")
c=sqlite3.connect(args.database.resolve().as_uri()+'?mode=ro',uri=True)
roles='rfp rfq quotes requests businessdevelopment bd bizdev commercial sales business inquiries enquiries enquiry inquiry contact contactus info hello office partnerships solutions ask'.split()
def same(host,domain):
 return host==domain or host.endswith('.'+domain) or (domain.endswith('.'+host) and host.count('.')>=1 and host not in ('co.uk','co.jp','com.au','com.cn'))
def page(url,host):
 u=up.urlparse(url)
 if not u.hostname or not same(u.hostname.lower(),host) or u.username or u.password or u.scheme not in ['http','https'] or '@' in u.path or '%40' in u.path or len(u.path)>240:return ''
 return up.urlunparse(('https',u.hostname,u.path,'','',''))
out=[]
for k,name,host,office in c.execute("select company_id,company_name,lower(website),office_countries from vendors where identity_status='domain and name' order by company_id"):
 assert re.fullmatch('[a-z0-9.-]+',host)
 mails=set();pages=set()
 for f,v,u in c.execute("select field,value,url from enrichment_facts where company_id=? and field in ('business_email','contact_page')",(k,)):
  if f=='contact_page':
   link=page(v,host)
   if link:pages.add(link)
  else:
   v=v.strip().lower()
   if not re.fullmatch('[a-z]+@[a-z0-9.-]+',v):continue
   role,domain=v.split('@')
   link=page(u,host)
   if role in roles and same(domain,host) and 'remove-this' not in domain and link:
    mails.add((roles.index(role),len(link),v,link))
 preferred=min(mails)[2:] if mails else ('','')
 contact=min(pages,key=lambda u:('contact' not in u.lower(),len(u),u),default='')
 countries=sorted(set((office or '').split(','))-{''})
 assert all(re.fullmatch('[A-Z]{2}',x) for x in countries)
 out.append([name,host,*preferred,contact,countries])
assert len(out)==len(set(row[1] for row in out)) and out
print('Records / email / email source / contact page / offices',len(out),*[sum(bool(x[i]) for x in out) for i in [2,3,4,5]])
print('Duplicate selected addresses',sum(1 for k,v in collections.Counter(x[2] for x in out if x[2]).items() if v>1))
print('Max office count',max(len(x[5]) for x in out))
blob=subprocess.check_output(['node','-e',"const z=require('node:zlib');process.stdout.write(z.brotliCompressSync(require('fs').readFileSync(0)).toString('base64'))"],input=json.dumps(out,separators=(',',':'),ensure_ascii=False).encode())
with target.open('xb') as f: f.write(blob)
print(len(blob))
