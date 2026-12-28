"""Export only public Indonesian Race 2027 fields. Run from trail-2027."""
import calendar, datetime, json, pathlib, sys, zipfile, math
import openpyxl

provinces = set('Aceh|Sumatera Utara|Sumatera Barat|Riau|Kepulauan Riau|Jambi|Bengkulu|Sumatera Selatan|Kepulauan Bangka Belitung|Lampung|Banten|DKI Jakarta|Jawa Barat|Jawa Tengah|Yogyakarta|Jawa Timur|Bali|Nusa Tenggara Barat|Nusa Tenggara Timur|Kalimantan Barat|Kalimantan Tengah|Kalimantan Selatan|Kalimantan Timur|Kalimantan Utara|Sulawesi Utara|Gorontalo|Sulawesi Tengah|Sulawesi Barat|Sulawesi Selatan|Sulawesi Tenggara|Maluku|Maluku Utara|Papua|Papua Barat|Papua Selatan|Papua Tengah|Papua Pegunungan|Papua Barat Daya'.split('|'))
aliases={'NTB':'Nusa Tenggara Barat','NTT':'Nusa Tenggara Timur','Batam':'Kepulauan Riau','Kab. Semarang':'Jawa Tengah','DI Yogyakarta':'Yogyakarta','DIY':'Yogyakarta','Jakarta':'DKI Jakarta'}
labels={'FAMILY':'Family','RELAY 4':'Relay 4','RELAY 2':'Relay 2','TRAIL WALK':'Trail Walk','FAJAR':'Fajar','SENJA':'Senja','DAY':'Day','NIGHT':'Night','AVAILABLE:':'Day / Midnight','LOOP ABOUT 12 HOURS':'Loop','RELAY':'Relay'}
def require(ok):
    if not ok: raise ValueError('Unexpected Race 2027 layout or value. Keeping previous data.')
def number(v,maximum=100000):
    if v in (None,'','-'): return None
    require(type(v) in (int,float) and math.isfinite(v) and 0<=v<=maximum)
    return v
def clean(v):
    require(isinstance(v,str) and 0<len(v.strip())<160 and not any(x in v for x in '<>'))
    return v.strip()
def parse(path):
    with zipfile.ZipFile(path) as z: require(sum(x.file_size for x in z.infolist())<30000000)
    s=openpyxl.load_workbook(path,data_only=True,keep_links=False)['Race 2027']
    require(s.max_row<10000 and s.max_column<120)
    for col,label in enumerate(['Month','Date Start','Race Name','Location','Distance','Elevation Gain','COT','Mt. Level','Effort','Effort per','Vertical Density','ITRA','UTMB','Registration Fee'],1):
        require(str(s.cell(1,col).value).startswith(label))
    require(s['U1'].value=='STATUS')
    a=[]; m=0; race=None
    for cells in s.iter_rows(min_row=2):
        r=[c.value for c in cells]
        if not any(r[:7]): continue
        if r[0]: m=list(calendar.month_name).index(r[0].strip().title())
        if r[2]:
            loc=clean(r[3]); prov=loc.split(',')[-1].strip();prov=aliases.get(prov,prov)
            if prov in ['Thailand','Japan','Malaysia','South Korea','Hong Kong','Vietnam','Singapore','Philippines','China','Taiwan']:
                race=None;continue
            require(m and prov in provinces)
            day=number(r[1],31)
            if day is not None: datetime.date(2027,m,int(day))
            race=[clean(r[2]),loc,prov,m,day,clean(r[20]) if r[20] else None,[]]
            a.append(race)
        if race is None or not str(r[4] or '').strip():continue
        note=cells[4].comment
        label=labels.get(note.text.splitlines()[0].strip().upper(),'') if note else ''
        km=number(r[4],2000); eg=number(r[5]);require(km and km>0)
        race[-1].append([km,eg,number(r[6],1000),number(r[13],100000000),'-' if r[7]=='-' else number(r[7],20),clean(r[11]) if isinstance(r[11],str) else number(r[11],10),clean(r[12]) if r[12] else None,round(number(r[8]),2) if eg is not None and r[8] else None,label])
    require(len(a)>=80 and sum(len(x[-1]) for x in a)>=300 and m==12)
    return a
if __name__=='__main__':
    races=parse(sys.argv[1])
    dest=pathlib.Path('races.json')
    if dest.exists():
        prev=json.loads(dest.read_text())['races']
        require(len(races)>=len(prev)*.9 and sum(len(x[-1]) for x in races)>=.9*sum(len(x[-1]) for x in prev))
        if races==prev:sys.exit(0)
    dest.write_text(json.dumps(dict(updated=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),races=races),ensure_ascii=False,indent=1)+'\n')
