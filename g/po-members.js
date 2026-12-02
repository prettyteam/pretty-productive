/* Pretty Obsessed member savings (Alexandra, Nov 30 2026). On Pretty Life only.
   A card with a button that opens her private "Pretty Obsessed Members (YTD Savings)" sheet
   (in Business Brain > Front Desk & Inventory, private to her Google account): each member's points,
   $50 service dollars used (code PO50), free services, gifts and YTD saved.
   No member names or numbers are ever in this file. Use: POMembers.mount(element). */
(function(){
const SHEET='https://docs.google.com/spreadsheets/d/1qMZLe-jUMzTwa0_zmjtzrsvWtu9og9rU92tvOZY_oSU/edit';
/* Dec 1 2026: "Running Files" tab = each member's sign-up date, billing, total saved, what we owe them and to-dos */
const FILES=SHEET+'#gid=777001';
const SAVINGS=SHEET+'#gid=0';
const CSS=`
@font-face{font-family:POBody;src:url(https://prettyteam.taffetadesign.com/g/libertinus-sans-latin-400-normal.woff2) format("woff2")}
.po{box-sizing:border-box;max-width:380px;width:100%;margin:0 auto;background:#f2f1ec;color:#000;border:1px solid #000;outline:1px solid #000;outline-offset:-6px;
  padding:20px 18px 18px;display:flex;flex-direction:column;gap:12px;font-family:POBody,"Libertinus Sans",system-ui,sans-serif;text-align:center}
.po *{box-sizing:border-box}
.po .po-k{font-size:10.5px;letter-spacing:.28em;display:flex;align-items:center;justify-content:center;gap:12px;margin:0}
.po .po-k::before,.po .po-k::after{content:"";width:28px;height:1px;background:#000}
.po .po-h{font-family:"Playfair Display",Georgia,serif;font-weight:400;font-size:23px;margin:0}
.po .po-d{font-size:12.5px;color:#555;margin:-4px 0 0;line-height:1.4}
.po .po-big{all:unset;cursor:pointer;display:block;text-align:center;background:#000;color:#f2f1ec;font-size:11px;letter-spacing:.24em;padding:13px 12px;border:1px solid #000}
.po .po-ghost{all:unset;cursor:pointer;display:block;text-align:center;background:transparent;color:#000;font-size:11px;letter-spacing:.24em;padding:12px;border:1px solid #000}
.po .po-big:focus-visible,.po .po-ghost:focus-visible{outline:2px solid #000;outline-offset:3px}`;
function css(){
  if(document.getElementById('po-css'))return;
  const f=document.createElement('link');f.rel='stylesheet';f.href='https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400&display=swap';document.head.appendChild(f);
  const s=document.createElement('style');s.id='po-css';s.textContent=CSS;document.head.appendChild(s)}
function el(){
  css();
  const box=document.createElement('div');box.className='po';
  const k=document.createElement('p');k.className='po-k';k.textContent='PRETTY OBSESSED';box.appendChild(k);
  const h=document.createElement('p');h.className='po-h';h.textContent='Members';box.appendChild(h);
  const d=document.createElement('p');d.className='po-d';d.textContent='Every member’s running file: sign-up date, billing, what they’ve saved, and anything we owe them.';box.appendChild(d);
  const a=document.createElement('a');a.className='po-big';a.href=FILES;a.target='_blank';a.rel='noopener';a.textContent='OPEN RUNNING FILES';box.appendChild(a);
  const b=document.createElement('a');b.className='po-ghost';b.href=SAVINGS;b.target='_blank';b.rel='noopener';b.textContent='SEE MEMBER SAVINGS';box.appendChild(b);
  return box}
function mount(target){if(!target)return null;target.innerHTML='';const b=el();target.appendChild(b);return b}
window.POMembers={el,mount};
})();
