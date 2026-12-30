"use strict";
/* FlowFix Plumbing — plumbing service booking for Dhaka (original fictional brand).
   All state lives in the browser via localStorage (ff_ prefix). Passwords are kept
   only as per-user salted iterated hashes, never in plain text, and never sent
   anywhere. Payment methods are chosen by name only; no card numbers, PINs or
   wallet credentials are ever asked for or stored. */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const taka=n=>"৳"+Math.round(n).toLocaleString("en-IN");
const store={get(k,d){try{const v=localStorage.getItem("ff_"+k);return v?JSON.parse(v):d}catch(e){return d}},
 set(k,v){try{localStorage.setItem("ff_"+k,JSON.stringify(v))}catch(e){}}};
const img=f=>"images/"+f+".jpg";
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const qs=new URLSearchParams(location.search);
function hashPw(pw,salt){let h1=0xdeadbeef^salt.length,h2=0x41c6ce57^salt.length;const s=salt+"::"+pw;
 for(let r=0;r<500;r++){for(let i=0;i<s.length;i++){const ch=s.charCodeAt(i);
  h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677)}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
  h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909)}
 return (h2>>>0).toString(16).padStart(8,"0")+(h1>>>0).toString(16).padStart(8,"0")}
const initials=n=>String(n).trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase();
const stars=r=>"★★★★★".slice(0,Math.round(r))+"☆☆☆☆☆".slice(0,5-Math.round(r));
const fmtDate=d=>new Date(d+"T00:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
const todayStr=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const SLOTS=["08:00 AM","09:30 AM","11:00 AM","12:30 PM","02:00 PM","03:30 PM","05:00 PM","06:30 PM","08:00 PM"];
function slotFull(date,slot){let h=0;const s=date+slot;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h%6===0}
function toast(msg,kind){let box=$("#toasts");if(!box){box=document.createElement("div");box.id="toasts";document.body.appendChild(box)}
 const t=document.createElement("div");t.className="toast "+(kind||"");t.innerHTML=msg;box.appendChild(t);
 setTimeout(()=>{t.style.opacity="0";setTimeout(()=>t.remove(),300)},4600)}
const validEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const validPhone=p=>/^(\+?880|0)1[3-9]\d{8}$/.test(String(p).replace(/[\s-]/g,""));
function fieldErr(id,bad){const f=$("#f-"+id);if(f)f.classList.toggle("invalid",!!bad);return !bad}
const currentUser=()=>{const e=store.get("session",null);if(!e)return null;
 return store.get("users",[]).find(u=>u.email===e)||null};

/* ---------------- catalogue data (all fictional) ---------------- */
const AREAS=[
 {name:"Dhanmondi",fee:0,eta:"Within 2 hours"},{name:"Lalmatia",fee:0,eta:"Within 2 hours"},
 {name:"Mohammadpur",fee:50,eta:"Same day"},{name:"Shyamoli",fee:50,eta:"Same day"},
 {name:"Tejgaon",fee:50,eta:"Same day"},{name:"Eskaton",fee:50,eta:"Same day"},
 {name:"Gulshan",fee:100,eta:"Same day"},{name:"Banani",fee:100,eta:"Same day"},
 {name:"Baridhara",fee:100,eta:"Next day"},{name:"Bashundhara R/A",fee:100,eta:"Same day"},
 {name:"Badda",fee:100,eta:"Same day"},{name:"Rampura",fee:100,eta:"Same day"},
 {name:"Aftabnagar",fee:100,eta:"Next day"},{name:"Khilgaon",fee:100,eta:"Same day"},
 {name:"Motijheel",fee:100,eta:"Next day"},{name:"Wari",fee:150,eta:"Next day"},
 {name:"Old Dhaka",fee:150,eta:"Next day"},{name:"Mirpur",fee:150,eta:"Same day"},
 {name:"Uttara",fee:200,eta:"Next day"},{name:"Jatrabari",fee:200,eta:"Next day"}];
const areaFee=n=>{const a=AREAS.find(x=>x.name===n);return a?a.fee:0};

const CATS=["Repairs","Installation","Drains & Pipes","Water Systems","Commercial"];
const SERVICES=[
 {id:"emergency-callout",name:"24/7 Emergency Callout",cat:"Repairs",img:"svc-emergency",price:1499,hrs:1.5,rating:4.9,reviews:2841,bookings:15230,pop:1,
  blurb:"Burst pipe, overflowing toilet or water pouring through the ceiling? A FlowFix emergency plumber reaches most Dhaka neighbourhoods within 2 hours, day or night.",
  inc:["Arrival within 2 hours in core areas","Immediate shut-off and damage control","On-the-spot repair where possible","Temporary sealing if parts are needed","Written quote before any extra work","30-day workmanship warranty","Night, weekend and holiday cover","Follow-up check call next morning"]},
 {id:"leak-repair",name:"Leak Detection & Repair",cat:"Repairs",img:"svc-leak",price:999,hrs:1.5,rating:4.9,reviews:2317,bookings:11840,pop:1,
  blurb:"Dripping taps, damp walls and mystery puddles traced to the source with pressure testing and acoustic listening, then repaired the same visit.",
  inc:["Full leak trace with pressure gauge","Tap washer and cartridge replacement","Joint resealing with PTFE and compound","Flexible hose replacement if perished","Water meter creep test","Before-and-after photos","30-day leak-free warranty","Advice to prevent repeat leaks"]},
 {id:"drain-unblocking",name:"Drain & Sink Unblocking",cat:"Drains & Pipes",img:"svc-drain",price:899,hrs:1,rating:4.8,reviews:1986,bookings:10420,pop:1,
  blurb:"Slow or fully blocked kitchen sinks, basin wastes and floor drains cleared with professional augers and high-pressure flushing — no harsh chemicals left behind.",
  inc:["Motorised auger clearing up to 10 m","Bottle trap removed and cleaned","High-pressure flush of the line","Grease and hair mass removal","Flow test on every connected outlet","Drain cover refitted and sealed","Odour neutralising rinse","Blockage prevention guidance"]},
 {id:"tap-repair",name:"Tap & Faucet Repair",cat:"Repairs",img:"svc-tap",price:699,hrs:1,rating:4.8,reviews:1745,bookings:9310,
  blurb:"From a single dripping bib tap to a stiff mixer cartridge, we strip, descale, reseal and rebuild your taps so they turn smoothly and shut off clean.",
  inc:["Washer, O-ring and cartridge service","Limescale descaling of aerators","Spindle greasing and reseating","Handle and flange tightening","Hot and cold balance check","Leak test under full pressure","Chrome polished after service","30-day drip-free warranty"]},
 {id:"bathroom-fitting",name:"Bathroom Fitting Installation",cat:"Installation",img:"svc-bathroom-fitting",price:2499,hrs:3,rating:4.9,reviews:1328,bookings:6840,pop:1,
  blurb:"Basins, mixer taps, health faucets, towel rails and mirrors fitted level, sealed watertight and tested — bring your own fittings or ask us to supply.",
  inc:["Basin and pedestal mounting","Mixer tap and waste installation","Health faucet and angle valves","Mirror, shelf and rail fixing","Silicone sealing of all edges","Supply lines pressure-tested","Old fitting removal included","Site left clean and dry"]},
 {id:"toilet-repair",name:"Toilet Repair & Replacement",cat:"Repairs",img:"svc-toilet",price:1299,hrs:2,rating:4.8,reviews:1512,bookings:7920,
  blurb:"Running cisterns, weak flushes, rocking pans and leaking bases fixed properly. Full commode replacement with new seal and seat in a single visit.",
  inc:["Fill valve and flush valve service","Syphon and handle replacement","Base seal and bolt renewal","Seat and lid fitting","Cistern leak and overflow test","Pan connector resealing","Flush volume optimisation","Old commode removal on replacement"]},
 {id:"shower-install",name:"Shower Installation & Repair",cat:"Installation",img:"svc-shower",price:2199,hrs:2.5,rating:4.9,reviews:1094,bookings:5610,
  blurb:"Rain showers, handheld sets and thermostatic mixers installed with balanced pressure, plus repairs for weak spray, temperature swings and leaking hoses.",
  inc:["Shower mixer and rail mounting","Overhead and handheld head fitting","Hose and slider replacement","Pressure and temperature balancing","Wall outlet resealing","Anti-scald setting check","Spray pattern test","Old shower removal included"]},
 {id:"geyser-service",name:"Geyser Installation & Service",cat:"Water Systems",img:"svc-geyser",price:1799,hrs:2,rating:4.9,reviews:1663,bookings:8230,pop:1,
  blurb:"Electric and gas geysers installed, serviced and safety-checked: element descaling, thermostat testing, anode inspection and leak-free connections.",
  inc:["Wall mounting and pipe connection","Heating element descaling","Thermostat and cut-out test","Magnesium anode inspection","Pressure relief valve check","Inlet filter cleaning","Full heat-up cycle test","Safety and usage briefing"]},
 {id:"water-pump",name:"Water Pump Repair & Installation",cat:"Water Systems",img:"svc-pump",price:1999,hrs:2.5,rating:4.8,reviews:987,bookings:4980,
  blurb:"No water upstairs? We repair and install booster and submersible pumps, pressure switches and automatic controllers so every floor gets steady flow.",
  inc:["Pump fault diagnosis","Impeller and seal replacement","Pressure switch calibration","Automatic controller setup","Non-return valve fitting","Suction line air-leak sealing","Flow test on the top floor","Energy-saving run-time settings"]},
 {id:"pipe-replacement",name:"Pipe Replacement & Repiping",cat:"Drains & Pipes",img:"svc-pipe-replacement",price:4999,hrs:6,rating:4.9,reviews:743,bookings:3210,
  blurb:"Corroded GI lines and leaking concealed pipes replaced with quality PPR or uPVC, pressure-tested before walls are closed, with a 1-year joint warranty.",
  inc:["Route survey and material estimate","PPR fusion or uPVC solvent joints","Concealed and surface line options","Full pressure test before closing","Valve and union points fitted","Wall chasing kept to a minimum","Old pipe removal","1-year joint warranty"]},
 {id:"kitchen-sink",name:"Kitchen Sink & Waste Fitting",cat:"Installation",img:"svc-kitchen-sink",price:1599,hrs:2,rating:4.8,reviews:1187,bookings:6040,
  blurb:"New kitchen sinks, mixer taps and waste kits fitted with proper fall to the drain, sealed edges and a leak test under a full basin of water.",
  inc:["Sink cut-out check and mounting","Mixer tap installation","Waste kit and trap assembly","Overflow connection","Edge silicone sealing","Full-basin leak test","Old sink removal included","Cabinet interior wiped dry"]},
 {id:"water-tank",name:"Water Tank Cleaning & Fitting",cat:"Water Systems",img:"svc-water-tank",price:1499,hrs:2.5,rating:4.8,reviews:856,bookings:4120,
  blurb:"Overhead and underground tanks scrubbed, disinfected and fitted with float valves and covers, so stored water stays clean between WASA supplies.",
  inc:["Tank drained and scrubbed","Food-safe disinfection rinse","Float valve and ballcock service","Lid and overflow screening","Inlet and outlet leak sealing","Sediment removal","Water clarity check on refill","Next-clean reminder card"]},
 {id:"bathroom-renovation",name:"Full Bathroom Plumbing Renovation",cat:"Installation",img:"svc-bathroom-renovation",price:14999,hrs:16,rating:5.0,reviews:412,bookings:1480,
  blurb:"Complete bathroom plumbing from first fix to final fitting: new supply and waste lines, commode, basin, shower and accessories, project-managed end to end.",
  inc:["Site survey and written plan","New supply and waste lines","Commode, basin and shower fitting","Concealed mixer installation","Waterproof sealing of penetrations","Pressure and drainage testing","Daily progress photos","1-year workmanship warranty"]},
 {id:"low-pressure",name:"Low Water Pressure Fix",cat:"Water Systems",img:"svc-low-pressure",price:1199,hrs:1.5,rating:4.7,reviews:934,bookings:4760,
  blurb:"Weak showers and slow-filling cisterns diagnosed floor by floor — blocked aerators, scaled valves, air locks and undersized lines sorted in one visit.",
  inc:["Pressure reading at every outlet","Aerator and filter descaling","Angle valve replacement","Air lock clearing","Line restriction tracing","Booster recommendation if needed","Before-and-after flow figures","30-day pressure warranty"]},
 {id:"sewer-line",name:"Sewer & Main Line Clearing",cat:"Drains & Pipes",img:"svc-sewer",price:3499,hrs:3.5,rating:4.8,reviews:521,bookings:2130,
  blurb:"Backed-up inspection chambers and main sewer lines cleared with heavy-duty machines, then flow-tested and treated to slow regrowth and grease build-up.",
  inc:["Inspection chamber opening and check","Heavy-duty machine clearing","Root and grease mass removal","Gradient and joint inspection","High-volume flush test","Chamber benching cleaned","Lid resealed and levelled","Maintenance schedule advice"]},
 {id:"commercial",name:"Commercial & Office Plumbing",cat:"Commercial",img:"svc-commercial",price:3999,hrs:4,rating:4.9,reviews:468,bookings:1890,
  blurb:"Washrooms, pantries and plant rooms for offices, restaurants and clinics kept compliant and running, with after-hours slots so your business never stops.",
  inc:["Multi-fixture washroom service","Pantry sink and grease trap care","Water heater and pump checks","Backflow and valve inspection","After-hours and weekend slots","Service report for your records","Priority emergency line","Monthly contract options"]},
 {id:"inspection",name:"Home Plumbing Inspection",cat:"Repairs",img:"svc-inspection",price:799,hrs:1,rating:4.9,reviews:1276,bookings:6530,
  blurb:"Buying, renting or renovating? A 40-point plumbing health check with pressure readings, photos and a written report of what needs attention and what it costs.",
  inc:["40-point fixture and pipe check","Static and dynamic pressure readings","Hidden leak indicators checked","Geyser and pump condition review","Drain flow test on all outlets","Photo report within 24 hours","Repair estimates by priority","Inspection fee credited to repairs"]},
 {id:"fittings-upgrade",name:"Premium Fittings Upgrade",cat:"Installation",img:"svc-fittings-upgrade",price:2999,hrs:3,rating:4.9,reviews:689,bookings:2940,
  blurb:"Swap tired chrome for brushed brass, matte black or sensor taps across the bathroom and kitchen, fitted and balanced by senior FlowFix installers.",
  inc:["Up to 6 fitting points upgraded","Concealed body alignment check","Sensor tap battery and calibration","Finish-safe tools and handling","Silicone colour-matched sealing","Pressure balance across outlets","Old fittings taken away","Care guide for new finishes"]},
 {id:"washing-machine",name:"Washing Machine Plumbing",cat:"Installation",img:"svc-washing-machine",price:999,hrs:1,rating:4.8,reviews:1043,bookings:5380,
  blurb:"Inlet taps, drain standpipes and leak-proof connections for front and top loaders, plus relocation of machines to balconies and utility areas.",
  inc:["Dedicated inlet tap fitting","Drain standpipe with trap","Hose clamp and seal renewal","Levelling and vibration check","Full wash-cycle leak test","Relocation within the flat","Old hose removal","Flood-safe valve option"]},
 {id:"boiler-heating",name:"Boiler & Hot Water System Care",cat:"Water Systems",img:"svc-boiler",price:2799,hrs:3,rating:4.8,reviews:377,bookings:1420,
  blurb:"Central hot-water boilers and circulation systems serviced for hotels, hospitals and large homes: burner, controls, expansion and safety valves checked.",
  inc:["Burner and heat exchanger check","Circulation pump service","Expansion vessel pressure test","Safety valve verification","Control and sensor calibration","Pipe insulation touch-up","Temperature log at outlets","Written service certificate"]}
];
const svcById=id=>SERVICES.find(s=>s.id===id);

const ADDONS=[
 {id:"extra-tap",name:"Extra tap service",desc:"One more tap stripped, resealed and tested",price:399},
 {id:"drain-flush",name:"Drain flush treatment",desc:"Enzyme flush for kitchen and bathroom lines",price:499},
 {id:"silicone",name:"Silicone resealing",desc:"Basin, bath and sink edges resealed",price:599},
 {id:"angle-valves",name:"Angle valve pair",desc:"Two new quarter-turn angle valves supplied and fitted",price:749},
 {id:"flex-hoses",name:"Flexible hose pair",desc:"Braided stainless hoses supplied and fitted",price:649},
 {id:"water-test",name:"Water quality test",desc:"TDS, hardness and chlorine readings with report",price:449},
 {id:"tank-check",name:"Tank level check",desc:"Overhead tank float and overflow inspected",price:549},
 {id:"priority",name:"Priority arrival window",desc:"First slot of the day, guaranteed window",price:699}];

const PLUMBERS=[
 {id:"rahim",name:"Md. Rahim Uddin",img:"plumber-2",role:"Master Plumber",rating:4.98,jobs:2140,years:14,rate:650,
  areas:["Dhanmondi","Lalmatia","Mohammadpur"],spec:["Leak repair","Repiping","Emergency"],bio:"Fourteen years on Dhaka's oldest buildings; Rahim can trace a concealed leak by ear and pressure gauge before a single tile comes off."},
 {id:"nasrin",name:"Nasrin Sultana",img:"plumber-1",role:"Senior Installation Specialist",rating:4.97,jobs:1685,years:9,rate:600,
  areas:["Gulshan","Banani","Baridhara"],spec:["Bathroom fitting","Premium fittings","Shower"],bio:"Nasrin leads our premium bathroom installs across Gulshan and Banani, known for millimetre-level fitting and spotless handovers."},
 {id:"sumon",name:"Sumon Chandra Das",img:"plumber-4",role:"Drain & Sewer Specialist",rating:4.95,jobs:1930,years:11,rate:600,
  areas:["Mirpur","Shyamoli","Tejgaon"],spec:["Drain unblocking","Sewer lines","Commercial"],bio:"Sumon runs the heavy machines: main lines, inspection chambers and restaurant grease traps are his daily bread."},
 {id:"farhana",name:"Farhana Akter",img:"plumber-3",role:"Water Systems Technician",rating:4.96,jobs:1218,years:7,rate:550,
  areas:["Uttara","Bashundhara R/A","Badda"],spec:["Geyser service","Water pump","Low pressure"],bio:"Farhana specialises in pumps, geysers and pressure problems in high-rise blocks, and explains every fix in plain language."},
 {id:"imran",name:"Imran Hossain",img:"plumber-6",role:"Emergency Response Plumber",rating:4.94,jobs:1762,years:8,rate:600,
  areas:["Motijheel","Wari","Old Dhaka"],spec:["Emergency","Burst pipes","Toilet repair"],bio:"Imran is on the night rota for Old Dhaka and Motijheel — calm under pressure, fast with a shut-off valve, tidy by morning."},
 {id:"shirin",name:"Shirin Rahman",img:"plumber-5",role:"Renovation Project Lead",rating:4.99,jobs:964,years:10,rate:700,
  areas:["Dhanmondi","Banani","Eskaton"],spec:["Renovation","Bathroom fitting","Inspection"],bio:"Shirin project-manages full bathroom renovations and pre-purchase inspections, with photo reports at every stage."},
 {id:"arif",name:"Arif Chowdhury",img:"plumber-7",role:"Pipe Fabrication Specialist",rating:4.93,jobs:1347,years:9,rate:580,
  areas:["Rampura","Khilgaon","Aftabnagar"],spec:["Repiping","Copper work","Boiler care"],bio:"Arif bends and brazes copper like sculpture and leads our PPR repiping crews on apartment blocks."},
 {id:"tanvir",name:"Tanvir Ahmed",img:"plumber-8",role:"Commercial Plumbing Lead",rating:4.92,jobs:1105,years:8,rate:620,
  areas:["Tejgaon","Gulshan","Motijheel"],spec:["Commercial","Boiler care","Water tank"],bio:"Tanvir keeps office towers, clinics and restaurants running with after-hours maintenance and clear service reports."},
 {id:"rakib",name:"Rakibul Islam",img:"plumber-9",role:"Installation Plumber",rating:4.91,jobs:987,years:6,rate:520,
  areas:["Jatrabari","Wari","Rampura"],spec:["Kitchen sink","Washing machine","Tap repair"],bio:"Rakib handles kitchen and utility installs across the south of the city — quick, careful and always leak-tested."},
 {id:"mamun",name:"Mamunur Rashid",img:"plumber-10",role:"Senior Repair Plumber",rating:4.95,jobs:1520,years:12,rate:590,
  areas:["Mohammadpur","Mirpur","Uttara"],spec:["Leak repair","Toilet repair","Tap repair"],bio:"Mamun has fixed just about everything that drips, runs or rattles in twelve years of repair work across west Dhaka."}];
const plumberById=id=>PLUMBERS.find(p=>p.id===id);

const PROMOS={FLOWFIX20:{pct:20,cap:800,label:"20% off, up to ৳800"},
 FIRSTFIX:{pct:15,cap:600,label:"15% off your first booking, up to ৳600"},
 EIDFIX:{pct:25,cap:1200,label:"25% off, up to ৳1,200"}};

const REVIEW_POOL=[
 ["Tasnim R.","Dhanmondi",5,"Booked at 9 in the morning, plumber at the door before lunch. Fixed the problem, tested everything twice and left the bathroom cleaner than he found it."],
 ["Ariful H.","Mirpur",5,"Transparent price before starting, no surprise charges at the end. The workmanship warranty card is a nice touch."],
 ["Priya D.","Banani",5,"Very professional — shoe covers, drop sheet, and a photo report on WhatsApp after the job. This is how plumbing service should feel."],
 ["Kamal U.","Uttara",4,"Arrived inside the promised window and sorted a problem two local mistris had failed on. Would book again without hesitation."],
 ["Shahina A.","Mohammadpur",5,"Explained the cause, showed me the worn part, and charged exactly the quoted amount. Rare honesty."],
 ["Rifat S.","Bashundhara R/A",5,"Emergency at midnight, water stopped within the hour. Calm, fast and fairly priced for a night callout."],
 ["Nusrat J.","Gulshan",5,"Fittings aligned perfectly and every joint tested in front of me. The finishing quality is excellent."],
 ["Tanmoy C.","Rampura",4,"Good communication from booking to completion, and the follow-up call next day was appreciated."]];
function reviewsFor(svc){let h=0;for(const c of svc.id)h=(h*31+c.charCodeAt(0))>>>0;
 return [0,1,2].map(i=>REVIEW_POOL[(h+i*3)%REVIEW_POOL.length])}

const PLANS=[
 {id:"essential",name:"Essential Care",monthly:799,tag:"For flats and small homes",
  feats:["2 preventive visits a year","Tap and valve health check","Drain flush treatment included","10% off all repairs","Priority booking line"]},
 {id:"family",name:"Family Shield",monthly:1299,pop:1,tag:"Most popular for family homes",
  feats:["4 preventive visits a year","Geyser service included yearly","Tank inspection included","15% off all repairs","Free emergency callout fee","Same-day priority slots"]},
 {id:"estate",name:"Estate & Commercial",monthly:2499,tag:"Duplexes, offices and restaurants",
  feats:["Monthly preventive visits","Pump and boiler checks included","20% off all repairs","Dedicated account manager","After-hours emergency cover","Quarterly written report"]}];

const POSTS=[
 {id:"hidden-leak-signs",title:"7 Signs of a Hidden Leak in Your Flat",cat:"Leak Prevention",img:"blog-leak",date:"2026-12-18",mins:5,
  excerpt:"A rising WASA bill, a warm patch of floor, a meter that creeps at night — the early warnings most Dhaka homeowners miss.",
  body:["Hidden leaks rarely announce themselves with a flood. In most Dhaka flats they start as a faint musty smell in a wardrobe, a skirting board that swells, or paint that bubbles along one wall. By the time water shows on the ceiling below, the pipe has often been weeping for months.",
  "The simplest test costs nothing: turn off every tap and appliance, then watch the water meter for fifteen minutes. If the dial creeps, water is going somewhere it should not. Check the commode cistern first — a silent overflow into the pan is the most common culprit — then flexible hoses under basins, which perish quietly inside cabinets.",
  "Warm patches on a bathroom floor can mean a hot-water line leaking under the tiles, while a sudden drop in pressure on one line only often points to a joint opening up inside the wall. Photograph any damp patch weekly; if it grows, call for a pressure test before hacking tiles. A proper trace finds the exact joint, so one tile comes off instead of ten.",
  "Prevention is mostly habit: replace flexible hoses every five years, know where your main valve is, and have angle valves exercised during a yearly check so they still turn when you need them. Small money, spent early, is the whole secret."]},
 {id:"drain-care",title:"Keep Kitchen Drains Clear: A Dhaka Home Guide",cat:"Drains",img:"blog-drain",date:"2026-12-10",mins:4,
  excerpt:"Cooking oil, rice water and tea leaves — why kitchen lines block here, and the weekly habits that stop it.",
  body:["Dhaka kitchens are hard on drains. Mustard and soybean oil, rice starch and tea leaves combine into a grey lining inside waste pipes that narrows month by month until the sink suddenly refuses to empty during a family dinner.",
  "The single biggest change is keeping oil out of the sink: wipe pans with paper before washing, and pour cooled oil into a bottle for disposal. A fine mesh strainer over the waste catches rice and leaves, and a kettle of hot (not boiling) water down the drain once a week melts the fresh grease film before it hardens.",
  "Avoid pouring chemical drain openers repeatedly — they attack old joints and rarely reach the real blockage. If the sink gurgles, drains slowly after rain, or smells despite cleaning, the trap or the line beyond it needs mechanical clearing. An auger removes the mass; chemicals only poke a hole through it.",
  "For restaurants and heavy home cooking, a quarterly enzyme flush keeps lines at full bore. FlowFix drain visits include a flow test on every connected outlet, so you know the whole line — not just the sink — is clear."]},
 {id:"geyser-safety",title:"Geyser Safety Checklist Before Winter",cat:"Water Systems",img:"blog-geyser",date:"2026-11-28",mins:6,
  excerpt:"Element scale, relief valves and anode rods: the annual checks that keep electric and gas geysers safe and efficient.",
  body:["Every winter, geysers that sat idle for months are switched on and expected to perform. Inside, scale has been building on the element, the magnesium anode has been quietly sacrificing itself, and the pressure relief valve may not have moved since installation.",
  "Start with the relief valve: lift its lever briefly with the power off — water should discharge and stop cleanly. A valve that drips constantly or refuses to move needs replacement, because it is the last line of defence if the thermostat fails. Check the inlet and outlet hoses for bulging or rust at the crimps, and look for white mineral trails that betray slow leaks.",
  "For gas geysers, the flue and ventilation matter as much as the water side. Soot around the burner, a yellow lazy flame, or a rotten-egg smell means switch off and call a technician before the next shower. Never run a gas geyser in a sealed bathroom without proper exhaust.",
  "An annual service — descaling the element, testing the thermostat and cut-out, inspecting the anode — typically restores heating speed and can cut electricity use noticeably. If your geyser is over eight years old and rumbling, plan replacement before it plans it for you."]},
 {id:"pressure-boost",title:"Low Water Pressure? Diagnose Before You Buy a Pump",cat:"Water Systems",img:"blog-pressure",date:"2026-11-15",mins:5,
  excerpt:"A booster pump is not always the answer. How to tell a blocked aerator from a building-wide supply problem.",
  body:["Weak showers invite one conclusion — buy a bigger pump. But in many flats the pump is fine and the restriction is a ৳50 aerator choked with sediment, an angle valve half-seized, or a flexible hose kinked behind the basin cabinet.",
  "Diagnose by comparison. If every outlet in the flat is weak, the problem is supply-side: tank level, main valve, or the building line. If only one bathroom suffers, work backwards from that shower head — unscrew it and check flow from the bare pipe. Strong flow means the head or hose; weak flow means the mixer or the line feeding it.",
  "Time how long a one-litre bottle takes to fill at the kitchen tap and at the bathroom. Healthy pressure fills it in about six to eight seconds. Readings far slower on the top floor only suggest head height — that is where a correctly sized booster earns its keep, ideally with an automatic controller so it never runs dry.",
  "A FlowFix pressure visit measures every outlet, descales what can be descaled, and only then recommends hardware, with before-and-after flow figures in writing. Sometimes the fix is a valve; sometimes it is a pump. Either way, you will know why."]}];
const postById=id=>POSTS.find(p=>p.id===id);

const FAQS=[
 ["How fast can a plumber reach my home?","In core areas like Dhanmondi, Lalmatia, Gulshan and Banani, emergency plumbers typically arrive within 2 hours. Standard bookings are offered same-day or next-day depending on your area — the areas page shows the exact estimate for your neighbourhood."],
 ["Are your prices fixed or estimates?","Service prices on this site are flat labour rates for the described job. If extra parts or work are needed, your plumber quotes in writing before starting, and nothing proceeds without your approval."],
 ["Do you charge for the visit if I do not proceed?","The home plumbing inspection is ৳799 and is credited in full toward any repair booked within 30 days. Emergency callout includes the first hour of work."],
 ["Which payment methods do you accept?","bKash, Nagad, card and cash after service. You choose the method at checkout; we never ask for card numbers, PINs or wallet credentials on this website."],
 ["Do you supply parts and fittings?","Yes — common parts like angle valves, hoses, cartridges and seals are carried on the van and priced before fitting. For premium fittings you may supply your own or ask us to source them."],
 ["What warranty do I get?","Repairs carry a 30-day workmanship warranty, repiping and renovation work carry 1 year on joints and workmanship. If the same fault returns inside the warranty, we fix it free."],
 ["Can I choose my plumber?","Yes. Browse plumber profiles, favourite the ones you like, and select a preferred plumber during booking. If they are unavailable at your slot, we confirm the nearest alternative with you first."],
 ["Do you work at night and on holidays?","Emergency cover runs 24/7, including Fridays and public holidays. Night callouts carry the standard emergency rate shown on the service page — no hidden surge."],
 ["How do maintenance plans work?","Choose Essential, Family Shield or Estate, pick monthly, quarterly or yearly billing, and we schedule preventive visits automatically. Plan members also get repair discounts and priority slots."],
 ["What if my area is not listed?","Join the waitlist on the areas page with your neighbourhood and phone number. We open new areas in batches and contact waitlisted homes first."],
 ["Can I reschedule or cancel a booking?","Any time from your dashboard, free of charge up to 2 hours before the slot. Rescheduling keeps your price and any promo you applied."],
 ["Are your plumbers verified?","Every FlowFix plumber is identity-checked, trade-tested and rated after each job. Profiles show real job counts, years of experience and specialities."]];

/* ---------------- layout ---------------- */
const NAV=[["services.html","Services"],["plumbers.html","Plumbers"],["plans.html","Plans"],
 ["areas.html","Areas"],["blog.html","Journal"],["faq.html","FAQ"],["contact.html","Contact"]];
function layout(active,main){
 const user=currentUser();
 const theme=document.documentElement.dataset.theme||"light";
 return `<div class="topstrip"><div class="wrap">
   <span>🚨 Burst pipe or flooding? Emergency plumbers across Dhaka, 24/7.</span>
   <span>Call <a href="tel:+8801700000000">+880 1700-000000</a> · Arrival within 2 hours in core areas</span>
 </div></div>
 <header class="site"><div class="wrap">
  <a class="logo" href="index.html"><span class="mark">🔧</span>Flow<em>Fix</em>&nbsp;Plumbing</a>
  <button class="icon-btn burger" id="burger" aria-label="Menu">☰</button>
  <nav class="main" id="mainnav">
   ${NAV.map(([h,l])=>`<a href="${h}" class="${active===h?"active":""}">${l}</a>`).join("")}
   <button class="icon-btn" id="themeBtn" aria-label="Toggle dark or light theme" title="Dark / light">${theme==="dark"?"☀️":"🌙"}</button>
   ${user?`<a href="dashboard.html">👤 ${esc(user.name.split(" ")[0])}</a>`
         :`<a href="login.html">Log in</a>`}
   <a class="btn small" href="booking.html">Book a plumber</a>
  </nav>
 </div></header>
 <main>${main}</main>
 <footer class="site"><div class="wrap">
  <div class="cols">
   <div>
    <a class="logo" href="index.html" style="margin-bottom:14px"><span class="mark">🔧</span>Flow<em>Fix</em>&nbsp;Plumbing</a>
    <p style="font-size:14.5px;max-width:320px">Dhaka's on-demand plumbing service: verified plumbers, flat ৳ pricing, 2-hour emergency arrival and a workmanship warranty on every job.</p>
    <p style="margin-top:14px;font-size:14.5px">House 12, Road 5, Dhanmondi<br>Dhaka 1205, Bangladesh<br>
    <a href="tel:+8801700000000" style="display:inline">+880 1700-000000</a><br>
    <a href="mailto:hello@flowfix.example" style="display:inline">hello@flowfix.example</a></p>
   </div>
   <div><h4>Popular services</h4>
    ${SERVICES.filter(s=>s.pop).slice(0,6).map(s=>`<a href="service.html?id=${s.id}">${esc(s.name)}</a>`).join("")}
    <a href="services.html">All 20 services →</a></div>
   <div><h4>Company</h4>
    <a href="about.html">About FlowFix</a><a href="plumbers.html">Our plumbers</a>
    <a href="plans.html">Maintenance plans</a><a href="areas.html">Service areas</a>
    <a href="blog.html">Plumbing journal</a><a href="faq.html">FAQ</a>
    <a href="contact.html">Contact us</a><a href="dashboard.html">My dashboard</a></div>
   <div><h4>Plumbing tips, monthly</h4>
    <p style="font-size:14.5px;margin-bottom:12px">One short email a month: leak prevention, geyser care and member-only offers.</p>
    <form class="news-form" id="newsForm"><input type="email" id="newsEmail" aria-label="Email address" autocomplete="email">
    <button class="btn small" type="submit">Join</button></form>
    <p style="font-size:13px;margin-top:14px">We accept bKash, Nagad, card and cash after service.</p></div>
  </div>
  <div class="foot-bar"><span>© ${new Date().getFullYear()} FlowFix Plumbing, Dhaka. All rights reserved.</span>
  <span>Licensed &amp; insured · 30-day workmanship warranty · Trade licence TRAD/DNCC/000000</span></div>
 </div></footer>`;
}
function mount(active,main,after){
 document.body.innerHTML=layout(active,main);
 const b=$("#burger");if(b)b.onclick=()=>$("#mainnav").classList.toggle("open");
 const t=$("#themeBtn");if(t)t.onclick=()=>{
   const next=document.documentElement.dataset.theme==="dark"?"light":"dark";
   document.documentElement.dataset.theme=next;store.set("theme",next);
   t.textContent=next==="dark"?"☀️":"🌙";toast("Theme set to <b>"+next+"</b> mode.","ok")};
 const nf=$("#newsForm");if(nf)nf.onsubmit=e=>{e.preventDefault();
   const em=$("#newsEmail").value.trim();
   if(!validEmail(em)){toast("Please enter a valid email address to join the newsletter.","bad");return}
   const list=store.get("newsletter",[]);if(!list.includes(em))list.push(em);store.set("newsletter",list);
   $("#newsEmail").value="";toast("Welcome aboard — plumbing tips will land in <b>"+esc(em)+"</b> monthly.","ok")};
 if(after)after();
 window.scrollTo(0,0);
}
const pageHero=(crumb,title,sub)=>`<div class="page-hero"><div class="wrap">
 <div class="crumb"><a href="index.html">Home</a> › ${crumb}</div><h1>${title}</h1><p>${sub}</p></div></div>`;
const ctaBand=()=>`<section style="padding-top:0"><div class="wrap"><div class="cta-band">
 <div><h2 style="font-size:27px">Water where it should not be?</h2>
 <p style="opacity:.92">Book in under two minutes. Flat price shown before we start, warranty after we finish.</p></div>
 <a class="btn" href="booking.html">Book a plumber now →</a></div></div></section>`;

const favs=()=>store.get("favServices",[]);
const favPlumbers=()=>store.get("favPlumbers",[]);
function toggleFav(id,btn){
 let f=favs();const on=f.includes(id);
 f=on?f.filter(x=>x!==id):[...f,id];store.set("favServices",f);
 if(btn){btn.classList.toggle("on",!on);btn.textContent=!on?"♥":"♡"}
 toast(on?"Removed from your saved services.":"Saved — find it anytime in your <a href='dashboard.html' style='color:#7dd3fc'>dashboard</a>.","ok");
}
function svcCard(s){
 const on=favs().includes(s.id);
 return `<article class="card svc-card">
  <div class="thumb"><a href="service.html?id=${s.id}"><img src="${img(s.img)}" alt="${esc(s.name)}" loading="lazy"></a>
   <span class="price-tag">${taka(s.price)}</span>
   <button class="fav-btn ${on?"on":""}" data-fav="${s.id}" aria-label="Save ${esc(s.name)}">${on?"♥":"♡"}</button></div>
  <div class="body"><div class="pad">
   <span class="chip">${esc(s.cat)}</span>
   <h3><a href="service.html?id=${s.id}">${esc(s.name)}</a></h3>
   <div><span class="stars">${stars(s.rating)}</span> <b>${s.rating.toFixed(1)}</b>
    <span class="muted small">(${s.reviews.toLocaleString()} reviews)</span></div>
   <p class="muted small" style="margin-top:7px">${esc(s.blurb)}</p>
   <div class="meta"><span>⏱ ${s.hrs} hr${s.hrs>1?"s":""}</span><span>🧰 ${s.bookings.toLocaleString()} jobs done</span>
    <span>🛡 30-day warranty</span></div>
  </div>
  <div class="foot"><a class="btn small ghost" href="service.html?id=${s.id}">Details</a>
   <a class="btn small" href="booking.html?service=${s.id}">Book now</a></div></div>
 </article>`;
}
function bindFavs(scope){(scope||document).querySelectorAll("[data-fav]").forEach(b=>b.onclick=e=>{
 e.preventDefault();toggleFav(b.dataset.fav,b)})}
function plumberCard(p){
 const on=favPlumbers().includes(p.id);
 return `<article class="card svc-card plumber-card">
  <div class="thumb"><img src="${img(p.img)}" alt="${esc(p.name)}" loading="lazy">
   <button class="fav-btn ${on?"on":""}" data-favp="${p.id}" aria-label="Save ${esc(p.name)}">${on?"♥":"♡"}</button></div>
  <div class="pad">
   <h3>${esc(p.name)}</h3><div class="muted small">${esc(p.role)} · ${p.years} yrs experience</div>
   <div style="margin-top:5px"><span class="stars">${stars(p.rating)}</span> <b>${p.rating.toFixed(2)}</b>
    <span class="muted small">· ${p.jobs.toLocaleString()} jobs</span></div>
   <div class="tags">${p.spec.map(x=>`<span class="chip">${esc(x)}</span>`).join("")}</div>
   <p class="muted small">📍 ${p.areas.map(esc).join(", ")}</p>
   <p class="muted small" style="margin-top:7px">${esc(p.bio)}</p>
  </div>
  <div class="foot"><a class="btn small" href="booking.html?plumber=${p.id}">Book ${esc(p.name.split(" ")[0])}</a></div>
 </article>`;
}
function bindFavPlumbers(scope){(scope||document).querySelectorAll("[data-favp]").forEach(b=>b.onclick=()=>{
 let f=favPlumbers();const on=f.includes(b.dataset.favp);
 f=on?f.filter(x=>x!==b.dataset.favp):[...f,b.dataset.favp];store.set("favPlumbers",f);
 b.classList.toggle("on",!on);b.textContent=!on?"♥":"♡";
 toast(on?"Removed from your saved plumbers.":"Plumber saved to your dashboard.","ok")})}

/* ---------------- home ---------------- */
function pageHome(){
 const pop=SERVICES.filter(s=>s.pop).slice(0,6);
 const top=[...PLUMBERS].sort((a,b)=>b.rating-a.rating).slice(0,4);
 mount("index.html",`
 <div class="hero"><div class="wrap"><div class="cols">
  <div>
   <span class="chip" style="background:rgba(14,165,233,.18);color:#7dd3fc;border-color:rgba(125,211,252,.4)">★ 4.9 from 21,400+ Dhaka homes</span>
   <h1 style="margin-top:16px">A plumber at your door, <span>before the water spreads.</span></h1>
   <p class="lead">FlowFix sends verified, uniformed plumbers across Dhaka with flat ৳ pricing shown upfront, 2-hour emergency arrival and a workmanship warranty on every single job.</p>
   <div class="cta"><a class="btn" href="booking.html">Book a plumber →</a>
    <a class="btn ghost" href="services.html" style="color:#7dd3fc;border-color:#38bdf8">Browse 20 services</a></div>
   <div class="hero-stats">
    <div><b>86,000+</b><span>jobs completed</span></div>
    <div><b>2 hrs</b><span>emergency arrival</span></div>
    <div><b>4.9 / 5</b><span>average rating</span></div>
    <div><b>20</b><span>areas covered</span></div>
   </div>
  </div>
  <div class="hero-photo"><img src="${img("hero")}" alt="FlowFix plumber repairing a pipe with a wrench">
   <div class="hero-badge"><span class="dot"></span><div><b>Plumbers available now</b>
    <div class="muted small">Next emergency slot: within 2 hours</div></div></div></div>
 </div></div></div>

 <section><div class="wrap">
  <div class="sec-head"><div class="kicker">Most booked</div><h2>Popular plumbing services</h2>
  <p class="muted">Flat labour prices, shown before you book. Parts, if needed, are quoted in writing first.</p></div>
  <div class="grid g3">${pop.map(svcCard).join("")}</div>
  <p style="text-align:center;margin-top:28px"><a class="btn blue" href="services.html">See all 20 services →</a></p>
 </div></section>

 <section style="background:var(--surface2)"><div class="wrap">
  <div class="sec-head"><div class="kicker">How it works</div><h2>Fixed in four steps</h2></div>
  <div class="steps">
   <div class="step"><div class="n">01</div><h3>Pick a service</h3><p class="muted small">Choose from 20 flat-priced services, or book a 40-point inspection if you are not sure.</p></div>
   <div class="step"><div class="n">02</div><h3>Choose a slot</h3><p class="muted small">Same-day and evening slots across 20 Dhaka areas, with your preferred plumber if you have one.</p></div>
   <div class="step"><div class="n">03</div><h3>We fix it</h3><p class="muted small">Uniformed, identity-checked plumber with shoe covers, drop sheets and a photo report.</p></div>
   <div class="step"><div class="n">04</div><h3>Pay your way</h3><p class="muted small">bKash, Nagad, card or cash after service — covered by our workmanship warranty.</p></div>
  </div>
 </div></section>

 <section><div class="wrap">
  <div class="sec-head"><div class="kicker">Meet the team</div><h2>Top-rated FlowFix plumbers</h2>
  <p class="muted">Identity-checked, trade-tested and rated after every job.</p></div>
  <div class="grid g4">${top.map(plumberCard).join("")}</div>
  <p style="text-align:center;margin-top:28px"><a class="btn blue" href="plumbers.html">Meet all 10 plumbers →</a></p>
 </div></section>

 <section style="background:var(--surface2)"><div class="wrap">
  <div class="sec-head"><div class="kicker">Homeowners say</div><h2>Trusted across Dhaka</h2></div>
  <div class="grid g3">${REVIEW_POOL.slice(0,3).map(r=>`<div class="card"><div class="pad">
   <span class="stars">${stars(r[2])}</span><p style="margin:10px 0">“${esc(r[3])}”</p>
   <div style="display:flex;gap:11px;align-items:center"><span class="avatar">${initials(r[0])}</span>
   <div><b>${esc(r[0])}</b><div class="muted small">${esc(r[1])}</div></div></div></div></div>`).join("")}</div>
 </div></section>

 <section><div class="wrap">
  <div class="sec-head"><div class="kicker">Plumbing journal</div><h2>From the FlowFix journal</h2></div>
  <div class="grid g4">${POSTS.map(p=>`<article class="card svc-card">
   <div class="thumb"><a href="article.html?id=${p.id}"><img src="${img(p.img)}" alt="${esc(p.title)}" loading="lazy"></a></div>
   <div class="pad"><span class="chip">${esc(p.cat)}</span>
   <h3 style="font-size:16.5px"><a href="article.html?id=${p.id}">${esc(p.title)}</a></h3>
   <p class="muted small">${esc(p.excerpt)}</p>
   <p class="muted small" style="margin-top:8px">${fmtDate(p.date)} · ${p.mins} min read</p></div>
  </article>`).join("")}</div>
 </div></section>
 ${ctaBand()}`,()=>{bindFavs();bindFavPlumbers()});
}

/* ---------------- services ---------------- */
function pageServices(){
 mount("services.html",`
 ${pageHero("Services","Plumbing services & flat prices","20 services with transparent ৳ labour pricing, real durations and a workmanship warranty. Search, filter and save the ones you need.")}
 <section style="padding-top:36px"><div class="wrap">
  <div class="toolbar">
   <div class="grow"><input id="q" type="search" aria-label="Search services" autocomplete="off"></div>
   <select id="sort" aria-label="Sort services">
    <option value="pop">Sort: Most booked</option><option value="price-asc">Price: low to high</option>
    <option value="price-desc">Price: high to low</option><option value="rating">Highest rated</option>
    <option value="name">Name A–Z</option></select>
   <div class="view-toggle"><button id="vGrid" class="on">▦ Grid</button><button id="vList">☰ List</button></div>
  </div>
  <div class="cat-row" id="cats"></div>
  <p class="muted small" id="count" style="margin-bottom:16px"></p>
  <div class="grid g3" id="results"></div>
 </div></section>${ctaBand()}`,()=>{
  let cat=qs.get("cat")||"All", view=store.get("svcView","grid");
  const cats=["All",...CATS,"♥ Saved"];
  const drawCats=()=>{$("#cats").innerHTML=cats.map(c=>
    `<button data-cat="${esc(c)}" class="${c===cat?"on":""}">${esc(c)}</button>`).join("");
   $$("#cats [data-cat]").forEach(b=>b.onclick=()=>{cat=b.dataset.cat;drawCats();draw()})};
  const draw=()=>{
   const q=$("#q").value.trim().toLowerCase(), sort=$("#sort").value;
   let list=SERVICES.filter(s=>(cat==="All"||(cat==="♥ Saved"?favs().includes(s.id):s.cat===cat))&&
     (!q||(s.name+" "+s.cat+" "+s.blurb).toLowerCase().includes(q)));
   list.sort((a,b)=>sort==="price-asc"?a.price-b.price:sort==="price-desc"?b.price-a.price:
     sort==="rating"?b.rating-a.rating:sort==="name"?a.name.localeCompare(b.name):b.bookings-a.bookings);
   $("#count").textContent=list.length+" of "+SERVICES.length+" services"+(cat!=="All"?" in "+cat:"");
   const box=$("#results");
   box.className="grid "+(view==="list"?"g2 list-view":"g3");
   box.innerHTML=list.length?list.map(svcCard).join(""):
     `<div class="empty" style="grid-column:1/-1"><div class="big">🔍</div>
      <h3>No services match that search</h3><p>Try a different keyword, or browse a category above.</p>
      <p style="margin-top:14px"><button class="btn small" id="resetQ">Clear search</button></p></div>`;
   bindFavs(box);
   const r=$("#resetQ");if(r)r.onclick=()=>{$("#q").value="";cat="All";drawCats();draw()};
  };
  const setView=v=>{view=v;store.set("svcView",v);
    $("#vGrid").classList.toggle("on",v==="grid");$("#vList").classList.toggle("on",v==="list");draw()};
  $("#q").addEventListener("input",draw);$("#sort").addEventListener("change",draw);
  $("#vGrid").onclick=()=>setView("grid");$("#vList").onclick=()=>setView("list");
  drawCats();setView(view);
 });
}

/* ---------------- service detail ---------------- */
function pageService(){
 const s=svcById(qs.get("id"))||SERVICES[0];
 const related=SERVICES.filter(x=>x.cat===s.cat&&x.id!==s.id).slice(0,3);
 const tiers=[["Standard flat / apartment",s.price],["Duplex / large home",Math.round(s.price*1.4/10)*10],
   ["Commercial premises",Math.round(s.price*1.8/10)*10]];
 mount("services.html",`
 ${pageHero(`<a href="services.html">Services</a> › ${esc(s.name)}`,esc(s.name),esc(s.blurb))}
 <section style="padding-top:36px"><div class="wrap"><div class="split">
  <div>
   <img src="${img(s.img)}" alt="${esc(s.name)}" style="border-radius:16px;height:380px;width:100%;object-fit:cover">
   <div style="display:flex;gap:10px;flex-wrap:wrap;margin:18px 0">
    <span class="chip">${esc(s.cat)}</span><span class="chip">⏱ About ${s.hrs} hour${s.hrs>1?"s":""}</span>
    <span class="chip">🛡 30-day warranty</span><span class="chip">🧰 ${s.bookings.toLocaleString()} jobs done</span></div>
   <h2 style="margin-bottom:6px">What is included</h2>
   <ul class="inc-list">${s.inc.map(i=>`<li>${esc(i)}</li>`).join("")}</ul>
   <h2 style="margin:26px 0 10px">Price by property type</h2>
   <div class="card"><table><tr><th>Property</th><th>Labour price</th></tr>
   ${tiers.map(t=>`<tr><td>${t[0]}</td><td><b>${taka(t[1])}</b></td></tr>`).join("")}</table></div>
   <p class="muted small" style="margin-top:10px">Parts are quoted in writing before fitting. Travel fee depends on your area (৳0–৳200) and is shown at booking.</p>
   <h2 style="margin:30px 0 4px">Customer reviews</h2>
   <p><span class="stars">${stars(s.rating)}</span> <b>${s.rating.toFixed(1)}</b>
    <span class="muted">from ${s.reviews.toLocaleString()} verified jobs</span></p>
   ${reviewsFor(s).map(r=>`<div class="review"><div style="display:flex;gap:11px;align-items:center">
     <span class="avatar">${initials(r[0])}</span><div><b>${esc(r[0])}</b>
     <div class="muted small">${esc(r[1])} · Verified booking</div></div>
     <span class="stars" style="margin-left:auto">${stars(r[2])}</span></div>
     <p style="margin-top:9px">${esc(r[3])}</p></div>`).join("")}
  </div>
  <aside class="card sticky"><div class="pad">
   <div class="muted small">Flat labour price from</div>
   <div style="font-size:36px;font-weight:900">${taka(s.price)}</div>
   <div class="sum-row"><span>Duration</span><b>${s.hrs} hr${s.hrs>1?"s":""}</b></div>
   <div class="sum-row"><span>Earliest slot</span><b>Today</b></div>
   <div class="sum-row"><span>Warranty</span><b>30 days</b></div>
   <a class="btn" style="width:100%;justify-content:center;margin-top:14px" href="booking.html?service=${s.id}">Book this service →</a>
   <button class="btn ghost" id="favBtn" style="width:100%;justify-content:center;margin-top:11px">
     ${favs().includes(s.id)?"♥ Saved to dashboard":"♡ Save for later"}</button>
   <p class="muted small" style="margin-top:14px">Promo codes at checkout: <b>FLOWFIX20</b> for 20% off, <b>FIRSTFIX</b> for 15% off your first booking.</p>
   <p class="muted small">Prefer to talk? <a href="tel:+8801700000000">Call +880 1700-000000</a></p>
  </div></aside>
 </div>
 ${related.length?`<h2 style="margin:44px 0 20px">Related services</h2>
  <div class="grid g3">${related.map(svcCard).join("")}</div>`:""}
 </div></section>${ctaBand()}`,()=>{
  bindFavs();
  $("#favBtn").onclick=()=>{toggleFav(s.id,null);
    $("#favBtn").textContent=favs().includes(s.id)?"♥ Saved to dashboard":"♡ Save for later"};
 });
}

/* ---------------- plumbers ---------------- */
function pagePlumbers(){
 mount("plumbers.html",`
 ${pageHero("Plumbers","Meet your FlowFix plumbers","10 verified professionals covering 20 Dhaka areas. Search by name, speciality or neighbourhood, save your favourites, and book directly.")}
 <section style="padding-top:36px"><div class="wrap">
  <div class="toolbar">
   <div class="grow"><input id="q" type="search" aria-label="Search plumbers" autocomplete="off"></div>
   <select id="area" aria-label="Filter by area"><option value="">All areas</option>
    ${AREAS.map(a=>`<option>${esc(a.name)}</option>`).join("")}</select>
   <select id="spec" aria-label="Filter by speciality"><option value="">All specialities</option>
    ${[...new Set(PLUMBERS.flatMap(p=>p.spec))].sort().map(x=>`<option>${esc(x)}</option>`).join("")}</select>
   <select id="sort" aria-label="Sort plumbers">
    <option value="rating">Sort: Highest rated</option><option value="jobs">Most jobs</option>
    <option value="years">Most experienced</option><option value="name">Name A–Z</option></select>
  </div>
  <p class="muted small" id="count" style="margin-bottom:16px"></p>
  <div class="grid g4" id="results"></div>
 </div></section>${ctaBand()}`,()=>{
  const draw=()=>{
   const q=$("#q").value.trim().toLowerCase(),area=$("#area").value,spec=$("#spec").value,sort=$("#sort").value;
   let list=PLUMBERS.filter(p=>(!area||p.areas.includes(area))&&(!spec||p.spec.includes(spec))&&
     (!q||(p.name+" "+p.role+" "+p.spec.join(" ")+" "+p.areas.join(" ")).toLowerCase().includes(q)));
   list.sort((a,b)=>sort==="jobs"?b.jobs-a.jobs:sort==="years"?b.years-a.years:
     sort==="name"?a.name.localeCompare(b.name):b.rating-a.rating);
   $("#count").textContent=list.length+" of "+PLUMBERS.length+" plumbers available";
   $("#results").innerHTML=list.length?list.map(plumberCard).join(""):
    `<div class="empty" style="grid-column:1/-1"><div class="big">🧑‍🔧</div>
     <h3>No plumber matches those filters</h3><p>Try widening the area or speciality — every plumber can travel for emergencies.</p></div>`;
   bindFavPlumbers($("#results"));
  };
  ["q","area","spec","sort"].forEach(id=>$("#"+id).addEventListener("input",draw));
  draw();
 });
}

/* ---------------- booking wizard ---------------- */
const PROPERTY=[["flat","Flat / apartment",1],["duplex","Duplex / large home",1.4],["commercial","Commercial premises",1.8]];
function bookingTotals(b){
 const s=svcById(b.service)||SERVICES[0];
 const mult=(PROPERTY.find(p=>p[0]===b.property)||PROPERTY[0])[2];
 const base=Math.round(s.price*mult/10)*10;
 const urgency=b.urgency==="emergency"?Math.round(base*0.3/10)*10:0;
 const addons=b.addons.reduce((t,id)=>{const a=ADDONS.find(x=>x.id===id);return t+(a?a.price:0)},0);
 const travel=areaFee(b.area);
 return {svc:s,base,urgency,addons,travel,total:base+urgency+addons+travel};
}
function summaryHtml(b,promo){
 const t=bookingTotals(b);
 const disc=promo?Math.min(Math.round(t.total*promo.pct/100),promo.cap):0;
 return `<h3 style="margin-bottom:10px">Booking summary</h3>
  <div class="sum-row"><span>${esc(t.svc.name)}</span><b>${taka(t.base)}</b></div>
  ${t.urgency?`<div class="sum-row"><span>Emergency priority (+30%)</span><b>${taka(t.urgency)}</b></div>`:""}
  ${b.addons.map(id=>{const a=ADDONS.find(x=>x.id===id);return a?
    `<div class="sum-row"><span>${esc(a.name)}</span><b>${taka(a.price)}</b></div>`:""}).join("")}
  <div class="sum-row"><span>Travel (${esc(b.area||"area not chosen")})</span><b>${t.travel?taka(t.travel):"Free"}</b></div>
  ${disc?`<div class="sum-row"><span>Promo discount</span><b class="neg">−${taka(disc)}</b></div>`:""}
  <div class="sum-row total"><span>Total</span><span>${taka(t.total-disc)}</span></div>
  <p class="muted small">Pay after the job by bKash, Nagad, card or cash. Parts quoted in writing before fitting.</p>`;
}
function pageBooking(){
 const user=currentUser();
 const b=Object.assign({service:qs.get("service")||"leak-repair",plumber:qs.get("plumber")||"",
   property:"flat",urgency:"standard",date:"",slot:"",addons:[],area:"Dhanmondi",
   name:user?user.name:"",phone:user?user.phone||"":"",email:user?user.email:"",
   address:"",notes:""},store.get("draftBooking",{}));
 if(qs.get("service"))b.service=qs.get("service");
 if(qs.get("plumber"))b.plumber=qs.get("plumber");
 let step=1;
 mount("booking.html",`
 ${pageHero("Book a plumber","Book your plumber","Four quick steps, flat price throughout. Your progress is saved on this device as you go.")}
 <section style="padding-top:36px"><div class="wrap"><div class="split">
  <div>
   <div class="wiz-steps" id="wizSteps"></div>
   <div class="card"><div class="pad" id="stepBox"></div></div>
  </div>
  <aside class="card sticky"><div class="pad" id="summary"></div></aside>
 </div></div></section>`,()=>{
  const save=()=>{store.set("draftBooking",b);$("#summary").innerHTML=summaryHtml(b)};
  const stepsBar=()=>{$("#wizSteps").innerHTML=
    ["Service & property","Date & time","Add-ons & plumber","Your details"].map((l,i)=>
    `<div class="ws ${step===i+1?"on":step>i+1?"done":""}">${i+1}. ${l}</div>`).join("")};
  const nav=(backLabel,nextLabel)=>`<div style="display:flex;gap:12px;margin-top:24px;flex-wrap:wrap">
    ${step>1?`<button class="btn ghost" id="backBtn">← ${backLabel||"Back"}</button>`:""}
    <button class="btn" id="nextBtn" style="margin-left:auto">${nextLabel||"Continue →"}</button></div>`;
  function render(){
   stepsBar();save();
   const box=$("#stepBox");
   if(step===1){
    box.innerHTML=`<h2 style="margin-bottom:16px">What needs fixing?</h2>
     <div class="field"><label for="svcSel">Service</label>
      <select id="svcSel">${CATS.map(c=>`<optgroup label="${esc(c)}">${
        SERVICES.filter(s=>s.cat===c).map(s=>`<option value="${s.id}" ${s.id===b.service?"selected":""}>${esc(s.name)} — ${taka(s.price)}</option>`).join("")}</optgroup>`).join("")}</select></div>
     <label>Property type</label>
     <div class="choice-grid" style="margin-bottom:18px">${PROPERTY.map(p=>
       `<button type="button" class="choice ${b.property===p[0]?"on":""}" data-prop="${p[0]}"><b>${p[1]}</b>
        <span class="muted small">${p[2]===1?"Standard rate":"×"+p[2]+" labour"}</span></button>`).join("")}</div>
     <label>How urgent is it?</label>
     <div class="choice-grid" style="grid-template-columns:1fr 1fr">
      <button type="button" class="choice ${b.urgency==="standard"?"on":""}" data-urg="standard"><b>Standard</b>
       <span class="muted small">Book a slot today or tomorrow</span></button>
      <button type="button" class="choice ${b.urgency==="emergency"?"on":""}" data-urg="emergency"><b>🚨 Emergency</b>
       <span class="muted small">Priority arrival, +30% labour</span></button></div>
     ${nav()}`;
    $("#svcSel").onchange=e=>{b.service=e.target.value;save()};
    $$("[data-prop]").forEach(x=>x.onclick=()=>{b.property=x.dataset.prop;render()});
    $$("[data-urg]").forEach(x=>x.onclick=()=>{b.urgency=x.dataset.urg;render()});
    $("#nextBtn").onclick=()=>{step=2;render()};
   }
   else if(step===2){
    const min=todayStr();
    const maxD=new Date();maxD.setDate(maxD.getDate()+21);
    const max=maxD.getFullYear()+"-"+String(maxD.getMonth()+1).padStart(2,"0")+"-"+String(maxD.getDate()).padStart(2,"0");
    if(!b.date)b.date=min;
    box.innerHTML=`<h2 style="margin-bottom:16px">When should we come?</h2>
     <div class="field" id="f-date"><label for="dateIn">Date</label>
      <input type="date" id="dateIn" min="${min}" max="${max}" value="${b.date}">
      <div class="err">Please pick a date within the next 3 weeks.</div></div>
     <label>Arrival window</label>
     <div class="slot-grid" id="slots"></div>
     <p class="muted small" style="margin-top:12px">Your plumber calls 30 minutes before arrival. Evening slots run until 8 PM; emergencies run all night.</p>
     ${nav()}`;
    const drawSlots=()=>{
     $("#slots").innerHTML=SLOTS.map(s=>{
       const full=slotFull(b.date,s);
       return `<button type="button" class="slot ${b.slot===s?"on":""}" data-slot="${s}" ${full?"disabled":""}>${s}${full?" · Full":""}</button>`}).join("");
     $$("[data-slot]").forEach(x=>x.onclick=()=>{b.slot=x.dataset.slot;drawSlots();save()});
    };
    $("#dateIn").onchange=e=>{b.date=e.target.value;b.slot="";drawSlots();save()};
    drawSlots();
    $("#backBtn").onclick=()=>{step=1;render()};
    $("#nextBtn").onclick=()=>{
      if(!b.date||b.date<min||b.date>max){fieldErr("date",true);toast("Please choose a valid date.","bad");return}
      fieldErr("date",false);
      if(!b.slot){toast("Please pick an arrival window to continue.","bad");return}
      step=3;render()};
   }
   else if(step===3){
    box.innerHTML=`<h2 style="margin-bottom:6px">Add-ons & preferred plumber</h2>
     <p class="muted small" style="margin-bottom:16px">Optional extras, fitted during the same visit at the prices shown.</p>
     ${ADDONS.map(a=>`<label class="addon"><input type="checkbox" data-addon="${a.id}" ${b.addons.includes(a.id)?"checked":""}>
       <span><b>${esc(a.name)}</b><br><span class="muted small">${esc(a.desc)}</span></span>
       <span class="pr">${taka(a.price)}</span></label>`).join("")}
     <div class="field" style="margin-top:18px"><label for="plumberSel">Preferred plumber</label>
      <select id="plumberSel"><option value="">First available (fastest)</option>
      ${PLUMBERS.map(p=>`<option value="${p.id}" ${p.id===b.plumber?"selected":""}>${esc(p.name)} — ★ ${p.rating.toFixed(2)} · ${esc(p.spec[0])}</option>`).join("")}</select></div>
     ${nav()}`;
    $$("[data-addon]").forEach(x=>x.onchange=()=>{
      b.addons=x.checked?[...b.addons,x.dataset.addon]:b.addons.filter(i=>i!==x.dataset.addon);save()});
    $("#plumberSel").onchange=e=>{b.plumber=e.target.value;save()};
    $("#backBtn").onclick=()=>{step=2;render()};
    $("#nextBtn").onclick=()=>{step=4;render()};
   }
   else{
    box.innerHTML=`<h2 style="margin-bottom:16px">Your details</h2>
     <div class="grid g2" style="gap:0 16px">
      <div class="field" id="f-name"><label for="nameIn">Full name</label>
       <input id="nameIn" value="${esc(b.name)}" autocomplete="name"><div class="err">Please enter your name.</div></div>
      <div class="field" id="f-phone"><label for="phoneIn">Mobile number</label>
       <input id="phoneIn" value="${esc(b.phone)}" autocomplete="tel" inputmode="tel">
       <div class="err">Enter a valid Bangladeshi mobile, e.g. 01712345678.</div></div>
     </div>
     <div class="field" id="f-email"><label for="emailIn">Email (for your booking receipt)</label>
      <input id="emailIn" type="email" value="${esc(b.email)}" autocomplete="email">
      <div class="err">Please enter a valid email address.</div></div>
     <div class="field"><label for="areaSel">Area</label>
      <select id="areaSel">${AREAS.map(a=>`<option ${a.name===b.area?"selected":""}>${esc(a.name)}</option>`).join("")}</select>
      <p class="muted small" id="areaNote" style="margin-top:6px"></p></div>
     <div class="field" id="f-address"><label for="addrIn">Full address (house, road, block)</label>
      <input id="addrIn" value="${esc(b.address)}" autocomplete="street-address">
      <div class="err">Please enter your address so the plumber can find you.</div></div>
     <div class="field"><label for="notesIn">Notes for the plumber (optional)</label>
      <textarea id="notesIn" rows="3">${esc(b.notes)}</textarea></div>
     ${nav("Back","Review & checkout →")}`;
    const areaNote=()=>{const a=AREAS.find(x=>x.name===b.area);
      $("#areaNote").textContent=a?("Arrival: "+a.eta+" · Travel fee: "+(a.fee?taka(a.fee):"Free")):""};
    areaNote();
    $("#areaSel").onchange=e=>{b.area=e.target.value;areaNote();save()};
    ["name","phone","email","address","notes"].forEach(k=>{
      $("#"+({name:"nameIn",phone:"phoneIn",email:"emailIn",address:"addrIn",notes:"notesIn"})[k])
        .addEventListener("input",e=>{b[k]=e.target.value;save()})});
    $("#backBtn").onclick=()=>{step=3;render()};
    $("#nextBtn").onclick=()=>{
      let ok=true;
      ok=fieldErr("name",b.name.trim().length<3)&&ok;
      ok=fieldErr("phone",!validPhone(b.phone))&&ok;
      ok=fieldErr("email",!validEmail(b.email))&&ok;
      ok=fieldErr("address",b.address.trim().length<8)&&ok;
      if(!ok){toast("Please fix the highlighted fields.","bad");return}
      store.set("pendingBooking",b);
      location.href="checkout.html"};
   }
  }
  render();
 });
}

/* ---------------- checkout ---------------- */
function pageCheckout(){
 const b=store.get("pendingBooking",null);
 if(!b){mount("checkout.html",`${pageHero("Checkout","Checkout","")}
   <section><div class="wrap"><div class="empty"><div class="big">🧾</div>
   <h2>No booking in progress</h2><p>Start a booking and your summary will appear here for payment.</p>
   <p style="margin-top:16px"><a class="btn" href="booking.html">Book a plumber →</a></p></div></div></section>`);
  return}
 let promo=null,pay="bkash";
 const t=bookingTotals(b), plumber=plumberById(b.plumber);
 mount("checkout.html",`
 ${pageHero("Checkout","Review & confirm","Check the details, apply a promo if you have one, and choose how you would like to pay after the job.")}
 <section style="padding-top:36px"><div class="wrap"><div class="split">
  <div>
   <div class="card"><div class="pad">
    <h2 style="margin-bottom:14px">Your booking</h2>
    <div style="display:flex;gap:16px;flex-wrap:wrap">
     <img src="${img(t.svc.img)}" alt="${esc(t.svc.name)}" style="width:150px;height:110px;object-fit:cover;border-radius:11px">
     <div>
      <h3>${esc(t.svc.name)}</h3>
      <p class="muted">📅 ${fmtDate(b.date)} · ${esc(b.slot)}${b.urgency==="emergency"?" · 🚨 Emergency":""}</p>
      <p class="muted">📍 ${esc(b.address)}, ${esc(b.area)}, Dhaka</p>
      <p class="muted">🧑‍🔧 ${plumber?esc(plumber.name):"First available plumber"}</p>
      <p class="muted">👤 ${esc(b.name)} · ${esc(b.phone)}</p>
      ${b.notes?`<p class="muted">📝 ${esc(b.notes)}</p>`:""}
     </div></div>
    <p style="margin-top:14px"><a href="booking.html">← Edit booking details</a></p>
   </div></div>
   <div class="card" style="margin-top:20px"><div class="pad">
    <h2 style="margin-bottom:6px">Payment method</h2>
    <p class="muted small" style="margin-bottom:16px">You pay after the job is done and tested. We never ask for card numbers, PINs or wallet credentials here.</p>
    <div id="payOpts">
    ${[["bkash","bKash","Pay to our merchant number after service","#e2136e","b"],
       ["nagad","Nagad","Pay to our merchant number after service","#f6921e","N"],
       ["card","Card","Plumber carries a card machine","#0a2540","💳"],
       ["cash","Cash","Pay the plumber in cash after service","#15803d","৳"]].map(m=>
     `<label class="pay-opt ${pay===m[0]?"on":""}" data-pay="${m[0]}">
       <input type="radio" name="pay" value="${m[0]}" ${pay===m[0]?"checked":""}>
       <span class="pay-ic" style="background:${m[3]}">${m[4]}</span>
       <span><b>${m[1]}</b><br><span class="muted small">${m[2]}</span></span></label>`).join("")}
    </div>
   </div></div>
  </div>
  <aside class="card sticky"><div class="pad">
   <div id="summary"></div>
   <div class="field" style="margin-top:16px"><label for="promoIn">Promo code</label>
    <div style="display:flex;gap:8px"><input id="promoIn" autocomplete="off" style="text-transform:uppercase">
    <button class="btn blue small" id="promoBtn" type="button">Apply</button></div>
    <p class="muted small" id="promoMsg" style="margin-top:6px">Try FLOWFIX20, FIRSTFIX or EIDFIX.</p></div>
   <button class="btn" id="confirmBtn" style="width:100%;justify-content:center">Confirm booking →</button>
   <p class="muted small" style="margin-top:12px">Free reschedule or cancellation up to 2 hours before your slot, from your dashboard.</p>
  </div></aside>
 </div></div></section>`,()=>{
  const draw=()=>{$("#summary").innerHTML=summaryHtml(b,promo)};
  draw();
  $$("[data-pay]").forEach(el=>el.onclick=()=>{pay=el.dataset.pay;
    $$("[data-pay]").forEach(x=>x.classList.toggle("on",x.dataset.pay===pay))});
  $("#promoBtn").onclick=()=>{
    const code=$("#promoIn").value.trim().toUpperCase();
    if(PROMOS[code]){promo=PROMOS[code];promo.code=code;
      $("#promoMsg").innerHTML="✅ <b>"+code+"</b> applied — "+promo.label+".";
      toast("Promo <b>"+code+"</b> applied.","ok")}
    else{promo=null;$("#promoMsg").textContent="That code is not recognised. Check the spelling and try again.";
      toast("Promo code not recognised.","bad")}
    draw()};
  $("#confirmBtn").onclick=()=>{
    const totals=bookingTotals(b);
    const disc=promo?Math.min(Math.round(totals.total*promo.pct/100),promo.cap):0;
    const ref="FF-"+Math.random().toString(36).slice(2,8).toUpperCase();
    const booking={id:uid(),ref,service:b.service,plumber:b.plumber||"",property:b.property,
      urgency:b.urgency,date:b.date,slot:b.slot,addons:b.addons,area:b.area,address:b.address,
      name:b.name,phone:b.phone,email:b.email,notes:b.notes,pay,
      promo:promo?promo.code:"",total:totals.total-disc,status:"confirmed",
      createdAt:new Date().toISOString(),rating:0};
    const all=store.get("bookings",[]);all.unshift(booking);store.set("bookings",all);
    store.set("pendingBooking",null);store.set("draftBooking",{});
    mount("checkout.html",`${pageHero("Booking confirmed","You are booked in 🎉","")}
     <section><div class="wrap"><div class="card" style="max-width:640px;margin:0 auto"><div class="pad" style="text-align:center">
      <div style="font-size:52px">✅</div>
      <h2>Booking reference ${ref}</h2>
      <p class="muted" style="margin:10px 0">${esc(t.svc.name)} · ${fmtDate(b.date)} at ${esc(b.slot)}<br>
      ${plumber?esc(plumber.name)+" will call you 30 minutes before arrival.":"Your plumber will call 30 minutes before arrival."}<br>
      Total to pay after service: <b>${taka(booking.total)}</b> by ${pay==="bkash"?"bKash":pay==="nagad"?"Nagad":pay}</p>
      <p style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:18px">
       <a class="btn" href="dashboard.html">View in dashboard</a>
       <a class="btn ghost" href="services.html">Browse more services</a></p>
     </div></div></div></section>`);
    toast("Booking <b>"+ref+"</b> confirmed.","ok");
  };
 });
}

/* ---------------- plans ---------------- */
function pagePlans(){
 let cycle="monthly";
 const priceFor=p=>cycle==="monthly"?p.monthly:cycle==="quarterly"?Math.round(p.monthly*3*0.92/10)*10
   :Math.round(p.monthly*12*0.8/10)*10;
 const cycleLabel=()=>cycle==="monthly"?"/ month":cycle==="quarterly"?"/ quarter":"/ year";
 mount("plans.html",`
 ${pageHero("Maintenance plans","Never think about plumbing again","Preventive visits, geyser and tank care, repair discounts and priority emergency cover — one simple plan for your home or business.")}
 <section style="padding-top:36px"><div class="wrap">
  <p style="text-align:center;margin-bottom:30px"><span class="seg" id="cycleSeg">
   <button data-cycle="monthly" class="on">Monthly</button>
   <button data-cycle="quarterly">Quarterly −8%</button>
   <button data-cycle="yearly">Yearly −20%</button></span></p>
  <div class="grid g3" id="planCards"></div>
 </div></section>
 <section style="background:var(--surface2)"><div class="wrap"><div class="split">
  <div>
   <div class="sec-head"><div class="kicker">Price calculator</div><h2>Estimate your plan</h2>
   <p class="muted">Tell us about your property and we will estimate the right cover and price instantly.</p></div>
   <div class="field"><label for="calcBath">Bathrooms: <b id="bathVal">2</b></label>
    <input type="range" id="calcBath" min="1" max="6" value="2"></div>
   <div class="field"><label for="calcProp">Property type</label>
    <select id="calcProp"><option value="flat">Flat / apartment</option>
     <option value="duplex">Duplex / large home</option><option value="commercial">Office / restaurant / clinic</option></select></div>
   <div class="field"><label for="calcVisits">Preventive visits per year: <b id="visitVal">4</b></label>
    <input type="range" id="calcVisits" min="2" max="12" step="2" value="4"></div>
   <label class="addon"><input type="checkbox" id="calcGeyser" checked>
    <span><b>Include yearly geyser service</b><br><span class="muted small">Descale, thermostat and safety checks</span></span>
    <span class="pr">+৳90/mo</span></label>
   <label class="addon"><input type="checkbox" id="calcTank">
    <span><b>Include tank cleaning</b><br><span class="muted small">Overhead tank scrub and disinfection</span></span>
    <span class="pr">+৳120/mo</span></label>
  </div>
  <aside class="card sticky"><div class="pad" id="calcOut"></div></aside>
 </div></div></section>${ctaBand()}`,()=>{
  const drawPlans=()=>{
   $("#planCards").innerHTML=PLANS.map(p=>`<div class="card plan-card ${p.pop?"pop":""}">
    ${p.pop?`<span class="pop-tag">Most popular</span>`:""}
    <h3>${esc(p.name)}</h3><p class="muted small">${esc(p.tag)}</p>
    <p style="margin:14px 0"><span class="amt">${taka(priceFor(p))}</span>
     <span class="muted">${cycleLabel()}</span></p>
    <ul class="inc-list" style="grid-template-columns:1fr">${p.feats.map(f=>`<li>${esc(f)}</li>`).join("")}</ul>
    <button class="btn ${p.pop?"":"blue"}" data-plan="${p.id}" style="width:100%;justify-content:center;margin-top:10px">
     Start ${esc(p.name)}</button></div>`).join("");
   $$("[data-plan]").forEach(btn=>btn.onclick=()=>{
     const p=PLANS.find(x=>x.id===btn.dataset.plan);
     store.set("plan",{id:p.id,name:p.name,cycle,price:priceFor(p),since:todayStr()});
     toast("<b>"+esc(p.name)+"</b> plan started ("+cycle+", "+taka(priceFor(p))+cycleLabel()+
       "). Manage it from your <a href='dashboard.html' style='color:#7dd3fc'>dashboard</a>.","ok")});
  };
  $$("#cycleSeg [data-cycle]").forEach(b=>b.onclick=()=>{cycle=b.dataset.cycle;
    $$("#cycleSeg [data-cycle]").forEach(x=>x.classList.toggle("on",x===b));drawPlans()});
  drawPlans();
  const calc=()=>{
   const bath=+$("#calcBath").value,visits=+$("#calcVisits").value,prop=$("#calcProp").value;
   $("#bathVal").textContent=bath;$("#visitVal").textContent=visits;
   let monthly=499+bath*150+visits*45+($("#calcGeyser").checked?90:0)+($("#calcTank").checked?120:0);
   if(prop==="duplex")monthly*=1.35;if(prop==="commercial")monthly*=1.9;
   monthly=Math.round(monthly/10)*10;
   const rec=prop==="commercial"?"Estate & Commercial":(bath>=3||visits>=4)?"Family Shield":"Essential Care";
   $("#calcOut").innerHTML=`<h3>Your estimate</h3>
    <p style="margin:12px 0"><span style="font-size:38px;font-weight:900">${taka(monthly)}</span>
     <span class="muted">/ month</span></p>
    <div class="sum-row"><span>Recommended plan</span><b>${rec}</b></div>
    <div class="sum-row"><span>Bathrooms covered</span><b>${bath}</b></div>
    <div class="sum-row"><span>Preventive visits</span><b>${visits} / year</b></div>
    <div class="sum-row"><span>Yearly billing saves</span><b class="neg">${taka(monthly*12*0.2)}</b></div>
    <button class="btn" id="calcStart" style="width:100%;justify-content:center;margin-top:16px">Start with this estimate</button>
    <p class="muted small" style="margin-top:11px">Estimate only — final price confirmed after a free property survey.</p>`;
   $("#calcStart").onclick=()=>{
     store.set("plan",{id:"custom",name:rec+" (custom estimate)",cycle:"monthly",price:monthly,since:todayStr()});
     toast("Plan estimate saved — see it in your <a href='dashboard.html' style='color:#7dd3fc'>dashboard</a>.","ok")};
  };
  ["calcBath","calcVisits","calcProp","calcGeyser","calcTank"].forEach(id=>
    $("#"+id).addEventListener("input",calc));
  calc();
 });
}

/* ---------------- areas ---------------- */
function pageAreas(){
 mount("areas.html",`
 ${pageHero("Service areas","Where FlowFix works","20 Dhaka neighbourhoods with same-day or next-day slots and 2-hour emergency arrival in core areas. Check your area below.")}
 <section style="padding-top:36px"><div class="wrap"><div class="split">
  <div>
   <div class="card"><div class="pad">
    <h2 style="margin-bottom:14px">Check your area</h2>
    <div class="field"><label for="areaQ">Your neighbourhood</label>
     <input id="areaQ" list="areaList" autocomplete="off" aria-label="Your neighbourhood">
     <datalist id="areaList">${AREAS.map(a=>`<option value="${esc(a.name)}">`).join("")}</datalist></div>
    <div id="areaResult"></div>
   </div></div>
   <div class="card" style="margin-top:20px"><div class="pad">
    <h2 style="margin-bottom:8px">Not covered yet?</h2>
    <p class="muted small" style="margin-bottom:16px">Join the waitlist and we will contact you first when plumbers open in your neighbourhood.</p>
    <form id="waitForm" novalidate>
     <div class="field" id="f-warea"><label for="wArea">Neighbourhood</label>
      <input id="wArea" autocomplete="off"><div class="err">Please enter your neighbourhood.</div></div>
     <div class="grid g2" style="gap:0 16px">
      <div class="field" id="f-wname"><label for="wName">Your name</label>
       <input id="wName" autocomplete="name"><div class="err">Please enter your name.</div></div>
      <div class="field" id="f-wphone"><label for="wPhone">Mobile number</label>
       <input id="wPhone" autocomplete="tel" inputmode="tel"><div class="err">Enter a valid Bangladeshi mobile.</div></div>
     </div>
     <button class="btn" type="submit">Join the waitlist</button>
    </form>
   </div></div>
  </div>
  <aside class="card sticky"><div class="pad">
   <h3 style="margin-bottom:12px">All covered areas</h3>
   <table><tr><th>Area</th><th>Arrival</th><th>Travel</th></tr>
   ${AREAS.map(a=>`<tr><td><b>${esc(a.name)}</b></td><td>${esc(a.eta)}</td><td>${a.fee?taka(a.fee):"Free"}</td></tr>`).join("")}
   </table>
  </div></aside>
 </div></div></section>${ctaBand()}`,()=>{
  const check=()=>{
   const q=$("#areaQ").value.trim().toLowerCase();
   const a=AREAS.find(x=>x.name.toLowerCase()===q)||
     (q.length>2?AREAS.find(x=>x.name.toLowerCase().includes(q)):null);
   $("#areaResult").innerHTML=!q?`<p class="muted small">Start typing — for example “Banani” or “Mirpur”.</p>`
    :a?`<div style="background:var(--surface2);border-radius:12px;padding:16px">
        <b>✅ Yes, we cover ${esc(a.name)}.</b>
        <p class="muted small" style="margin:6px 0 12px">Arrival: ${esc(a.eta)} · Travel fee: ${a.fee?taka(a.fee):"Free"} · Emergency cover 24/7</p>
        <a class="btn small" href="booking.html">Book a plumber in ${esc(a.name)} →</a></div>`
    :`<div style="background:var(--surface2);border-radius:12px;padding:16px">
        <b>We do not cover “${esc($("#areaQ").value.trim())}” yet.</b>
        <p class="muted small" style="margin-top:6px">Join the waitlist below and we will contact you first when we open there. For flooding emergencies, call <a href="tel:+8801700000000">+880 1700-000000</a> — we sometimes travel further for urgent jobs.</p></div>`;
  };
  $("#areaQ").addEventListener("input",check);check();
  $("#waitForm").onsubmit=e=>{e.preventDefault();
   const area=$("#wArea").value.trim(),name=$("#wName").value.trim(),phone=$("#wPhone").value.trim();
   let ok=true;
   ok=fieldErr("warea",area.length<3)&&ok;
   ok=fieldErr("wname",name.length<3)&&ok;
   ok=fieldErr("wphone",!validPhone(phone))&&ok;
   if(!ok){toast("Please fix the highlighted fields.","bad");return}
   const list=store.get("waitlist",[]);list.push({area,name,phone,at:new Date().toISOString()});
   store.set("waitlist",list);
   e.target.reset();
   toast("You are on the <b>"+esc(area)+"</b> waitlist, "+esc(name.split(" ")[0])+". We will call "+esc(phone)+" when we open there.","ok")};
 });
}

/* ---------------- about / contact / faq ---------------- */
function pageAbout(){
 mount("about.html",`
 ${pageHero("About","The plumbers Dhaka calls first","FlowFix started in 2019 with two vans in Dhanmondi and one rule: quote the price before touching a wrench. Today 10 verified plumbers cover 20 neighbourhoods — the rule has not changed.")}
 <section style="padding-top:40px"><div class="wrap">
  <div class="split">
   <img src="${img("about-team")}" alt="FlowFix plumber in safety gear holding a wrench"
     style="border-radius:16px;height:460px;width:100%;object-fit:cover;object-position:top">
   <div>
    <h2 style="margin-bottom:14px">Why homeowners switch to FlowFix</h2>
    <ul class="inc-list" style="grid-template-columns:1fr">
     <li><b>Flat prices, in writing.</b> The price on the site is the price on the invoice; parts are approved by you before fitting.</li>
     <li><b>Verified people.</b> Identity-checked, trade-tested, uniformed plumbers with photo ID and rated job histories.</li>
     <li><b>Fast when it matters.</b> 2-hour emergency arrival in core areas, 24/7 including holidays.</li>
     <li><b>Warranty that means something.</b> 30 days on repairs, 1 year on repiping and renovation joints.</li>
     <li><b>Clean handovers.</b> Shoe covers, drop sheets, photo reports and a follow-up call the next morning.</li>
    </ul>
    <div class="hero-stats" style="margin-top:22px">
     <div><b style="color:var(--text)">86,000+</b><span class="muted">jobs completed</span></div>
     <div><b style="color:var(--text)">21,400+</b><span class="muted">happy homes</span></div>
     <div><b style="color:var(--text)">98%</b><span class="muted">fixed first visit</span></div>
    </div>
   </div>
  </div>
  <h2 style="margin:48px 0 20px">What we stand for</h2>
  <div class="grid g3">
   ${[["🧾","No surprise bills","Every quote is written before work starts. If we find more, we stop and ask — never the other way round."],
      ["🛡","Guaranteed work","If the same fault returns inside the warranty window, the revisit and the labour are free."],
      ["🌱","Water-wise homes","We fit aerators, dual-flush valves and leak alarms that cut household water waste by up to a third."]]
     .map(v=>`<div class="card"><div class="pad"><div style="font-size:34px">${v[0]}</div>
      <h3 style="margin:8px 0">${v[1]}</h3><p class="muted">${v[2]}</p></div></div>`).join("")}
  </div>
 </div></section>${ctaBand()}`,()=>{});
}
function pageContact(){
 mount("contact.html",`
 ${pageHero("Contact","Talk to FlowFix","Emergencies are fastest by phone. For everything else, send a message and we reply within one working day.")}
 <section style="padding-top:36px"><div class="wrap"><div class="split">
  <div class="card"><div class="pad">
   <h2 style="margin-bottom:16px">Send a message</h2>
   <form id="contactForm" novalidate>
    <div class="grid g2" style="gap:0 16px">
     <div class="field" id="f-cname"><label for="cName">Your name</label>
      <input id="cName" autocomplete="name"><div class="err">Please enter your name.</div></div>
     <div class="field" id="f-cphone"><label for="cPhone">Mobile number</label>
      <input id="cPhone" autocomplete="tel" inputmode="tel"><div class="err">Enter a valid Bangladeshi mobile.</div></div>
    </div>
    <div class="field" id="f-cemail"><label for="cEmail">Email</label>
     <input id="cEmail" type="email" autocomplete="email"><div class="err">Please enter a valid email.</div></div>
    <div class="field"><label for="cTopic">Topic</label>
     <select id="cTopic"><option>Booking question</option><option>Emergency</option>
      <option>Maintenance plans</option><option>Commercial contract</option>
      <option>Careers — join as a plumber</option><option>Something else</option></select></div>
    <div class="field" id="f-cmsg"><label for="cMsg">Message</label>
     <textarea id="cMsg" rows="5"></textarea><div class="err">Please write a few words (at least 10 characters).</div></div>
    <button class="btn" type="submit">Send message →</button>
   </form>
  </div></div>
  <aside>
   <div class="card"><div class="pad">
    <h3>🚨 Emergency line</h3>
    <p style="font-size:22px;font-weight:850;margin:8px 0"><a href="tel:+8801700000000">+880 1700-000000</a></p>
    <p class="muted small">24/7, including Fridays and public holidays. Arrival within 2 hours in core areas.</p>
   </div></div>
   <div class="card" style="margin-top:18px"><div class="pad">
    <h3>Head office</h3>
    <p class="muted" style="margin-top:8px">House 12, Road 5, Dhanmondi<br>Dhaka 1205, Bangladesh</p>
    <p class="muted" style="margin-top:10px">Email: <a href="mailto:hello@flowfix.example">hello@flowfix.example</a><br>
    Office hours: Sat–Thu, 8 AM – 10 PM</p>
   </div></div>
   <div class="card" style="margin-top:18px"><div class="pad">
    <h3>Before you write…</h3>
    <p class="muted small" style="margin-top:8px">Prices, warranties, areas and rescheduling are answered on the
    <a href="faq.html">FAQ page</a>. Existing bookings can be rescheduled or cancelled instantly from your
    <a href="dashboard.html">dashboard</a>.</p>
   </div></div>
  </aside>
 </div></div></section>`,()=>{
  $("#contactForm").onsubmit=e=>{e.preventDefault();
   const name=$("#cName").value.trim(),phone=$("#cPhone").value.trim(),
     email=$("#cEmail").value.trim(),msg=$("#cMsg").value.trim();
   let ok=true;
   ok=fieldErr("cname",name.length<3)&&ok;
   ok=fieldErr("cphone",!validPhone(phone))&&ok;
   ok=fieldErr("cemail",!validEmail(email))&&ok;
   ok=fieldErr("cmsg",msg.length<10)&&ok;
   if(!ok){toast("Please fix the highlighted fields.","bad");return}
   const ref="MSG-"+Math.random().toString(36).slice(2,8).toUpperCase();
   const list=store.get("messages",[]);
   list.push({ref,name,phone,email,topic:$("#cTopic").value,msg,at:new Date().toISOString()});
   store.set("messages",list);e.target.reset();
   toast("Message received — reference <b>"+ref+"</b>. We reply within one working day.","ok")};
 });
}
function pageFaq(){
 mount("faq.html",`
 ${pageHero("FAQ","Frequently asked questions","Prices, warranties, payment, plans and everything in between. Search or browse below.")}
 <section style="padding-top:36px"><div class="wrap" style="max-width:860px">
  <div class="field"><input id="faqQ" type="search" aria-label="Search questions" autocomplete="off"></div>
  <div id="faqList"></div>
  <p class="muted" style="margin-top:22px">Still stuck? <a href="contact.html">Contact us</a> or call
   <a href="tel:+8801700000000">+880 1700-000000</a> — emergencies answered 24/7.</p>
 </div></section>${ctaBand()}`,()=>{
  const draw=()=>{
   const q=$("#faqQ").value.trim().toLowerCase();
   const list=FAQS.filter(f=>!q||(f[0]+" "+f[1]).toLowerCase().includes(q));
   $("#faqList").innerHTML=list.length?list.map(f=>`<div class="faq-item">
     <button class="faq-q" type="button">${esc(f[0])}<span>▾</span></button>
     <div class="faq-a">${esc(f[1])}</div></div>`).join(""):
    `<div class="empty"><div class="big">🔍</div><h3>No matching questions</h3>
     <p>Try different words, or ask us directly on the <a href="contact.html">contact page</a>.</p></div>`;
   $$(".faq-q").forEach(b=>b.onclick=()=>b.parentElement.classList.toggle("open"));
  };
  $("#faqQ").addEventListener("input",draw);draw();
 });
}

/* ---------------- blog ---------------- */
function pageBlog(){
 mount("blog.html",`
 ${pageHero("Journal","The FlowFix journal","Practical plumbing guidance for Dhaka homes: leak prevention, drain care, geyser safety and water pressure.")}
 <section style="padding-top:36px"><div class="wrap">
  <div class="grid g2">${POSTS.map(p=>`<article class="card svc-card">
   <div class="thumb"><a href="article.html?id=${p.id}"><img src="${img(p.img)}" alt="${esc(p.title)}" loading="lazy" style="height:230px"></a></div>
   <div class="pad"><span class="chip">${esc(p.cat)}</span>
    <h3 style="font-size:21px"><a href="article.html?id=${p.id}">${esc(p.title)}</a></h3>
    <p class="muted">${esc(p.excerpt)}</p>
    <p class="muted small" style="margin-top:10px">${fmtDate(p.date)} · ${p.mins} min read ·
     <a href="article.html?id=${p.id}">Read article →</a></p></div>
  </article>`).join("")}</div>
 </div></section>${ctaBand()}`,()=>{});
}
function pageArticle(){
 const p=postById(qs.get("id"))||POSTS[0];
 const more=POSTS.filter(x=>x.id!==p.id).slice(0,3);
 mount("blog.html",`
 ${pageHero(`<a href="blog.html">Journal</a> › ${esc(p.cat)}`,esc(p.title),
   fmtDate(p.date)+" · "+p.mins+" min read · By the FlowFix master plumbers")}
 <section style="padding-top:36px"><div class="wrap" style="max-width:820px">
  <img src="${img(p.img)}" alt="${esc(p.title)}" style="border-radius:16px;height:380px;width:100%;object-fit:cover;margin-bottom:26px">
  <div class="article-body">${p.body.map((para,i)=>
    (i===2?`<h3>The FlowFix way</h3>`:"")+`<p>${esc(para)}</p>`).join("")}</div>
  <div class="cta-band" style="margin:34px 0">
   <div><h3 style="font-size:22px">Rather leave it to a professional?</h3>
   <p style="opacity:.92">Flat prices, verified plumbers, warranty included.</p></div>
   <a class="btn" href="booking.html">Book a plumber →</a></div>
  <h2 style="margin-bottom:18px">Keep reading</h2>
  <div class="grid g3">${more.map(m=>`<article class="card svc-card">
   <div class="thumb"><a href="article.html?id=${m.id}"><img src="${img(m.img)}" alt="${esc(m.title)}" loading="lazy"></a></div>
   <div class="pad"><span class="chip">${esc(m.cat)}</span>
   <h3 style="font-size:16px"><a href="article.html?id=${m.id}">${esc(m.title)}</a></h3>
   <p class="muted small">${m.mins} min read</p></div></article>`).join("")}</div>
 </div></section>`,()=>{});
}

/* ---------------- accounts ---------------- */
function authShell(title,sub,inner){
 return `${pageHero(title,title,sub)}
 <section style="padding-top:36px"><div class="wrap"><div class="card auth-box"><div class="pad">${inner}</div></div></div></section>`;
}
function pageSignup(){
 mount("signup.html",authShell("Create your account",
  "Track bookings, save favourite plumbers and reschedule in seconds. Your password is stored only as a salted hash in this browser.",
  `<form id="signupForm" novalidate>
    <div class="field" id="f-sname"><label for="sName">Full name</label>
     <input id="sName" autocomplete="name"><div class="err">Please enter your full name.</div></div>
    <div class="field" id="f-semail"><label for="sEmail">Email</label>
     <input id="sEmail" type="email" autocomplete="email"><div class="err">Please enter a valid email address.</div></div>
    <div class="field" id="f-sphone"><label for="sPhone">Mobile number</label>
     <input id="sPhone" autocomplete="tel" inputmode="tel"><div class="err">Enter a valid Bangladeshi mobile, e.g. 01712345678.</div></div>
    <div class="field" id="f-spw"><label for="sPw">Password</label>
     <input id="sPw" type="password" autocomplete="new-password">
     <div class="err">Use at least 8 characters with a letter and a number.</div></div>
    <div class="field" id="f-spw2"><label for="sPw2">Confirm password</label>
     <input id="sPw2" type="password" autocomplete="new-password">
     <div class="err">Passwords do not match.</div></div>
    <button class="btn" type="submit" style="width:100%;justify-content:center">Create account →</button>
    <p class="muted small" style="text-align:center;margin-top:14px">Already have an account?
     <a href="login.html">Log in</a></p></form>`),()=>{
  $("#signupForm").onsubmit=e=>{e.preventDefault();
   const name=$("#sName").value.trim(),email=$("#sEmail").value.trim().toLowerCase(),
     phone=$("#sPhone").value.trim(),pw=$("#sPw").value,pw2=$("#sPw2").value;
   let ok=true;
   ok=fieldErr("sname",name.length<3)&&ok;
   ok=fieldErr("semail",!validEmail(email))&&ok;
   ok=fieldErr("sphone",!validPhone(phone))&&ok;
   ok=fieldErr("spw",!(pw.length>=8&&/[A-Za-z]/.test(pw)&&/\d/.test(pw)))&&ok;
   ok=fieldErr("spw2",pw!==pw2)&&ok;
   if(!ok){toast("Please fix the highlighted fields.","bad");return}
   const users=store.get("users",[]);
   if(users.some(u=>u.email===email)){
     toast("An account with that email already exists — try <a href='login.html' style='color:#7dd3fc'>logging in</a>.","bad");return}
   const salt=uid()+uid();
   users.push({name,email,phone,salt,hash:hashPw(pw,salt),createdAt:new Date().toISOString()});
   store.set("users",users);store.set("session",email);
   toast("Welcome to FlowFix, <b>"+esc(name.split(" ")[0])+"</b> — your account is ready.","ok");
   setTimeout(()=>location.href="dashboard.html",700)};
 });
}
function pageLogin(){
 mount("login.html",authShell("Welcome back",
  "Log in to manage bookings, saved services and your maintenance plan.",
  `<form id="loginForm" novalidate>
    <div class="field" id="f-lemail"><label for="lEmail">Email</label>
     <input id="lEmail" type="email" autocomplete="email"><div class="err">Please enter a valid email address.</div></div>
    <div class="field" id="f-lpw"><label for="lPw">Password</label>
     <input id="lPw" type="password" autocomplete="current-password"><div class="err">Please enter your password.</div></div>
    <button class="btn" type="submit" style="width:100%;justify-content:center">Log in →</button>
    <p class="muted small" style="text-align:center;margin-top:14px">
     <a href="forgot.html">Forgot your password?</a> · New to FlowFix? <a href="signup.html">Create an account</a></p>
   </form>`),()=>{
  $("#loginForm").onsubmit=e=>{e.preventDefault();
   const email=$("#lEmail").value.trim().toLowerCase(),pw=$("#lPw").value;
   let ok=true;
   ok=fieldErr("lemail",!validEmail(email))&&ok;
   ok=fieldErr("lpw",!pw)&&ok;
   if(!ok){toast("Please fix the highlighted fields.","bad");return}
   const user=store.get("users",[]).find(u=>u.email===email);
   if(!user||user.hash!==hashPw(pw,user.salt)){
     toast("Email or password is incorrect. Check both and try again.","bad");return}
   store.set("session",email);
   toast("Welcome back, <b>"+esc(user.name.split(" ")[0])+"</b>.","ok");
   setTimeout(()=>location.href="dashboard.html",700)};
 });
}
function pageForgot(){
 mount("forgot.html",authShell("Reset your password",
  "Enter your account email to receive a 6-digit reset code, then choose a new password.",
  `<form id="forgotForm" novalidate>
    <div class="field" id="f-femail"><label for="fEmail">Account email</label>
     <input id="fEmail" type="email" autocomplete="email"><div class="err">Please enter a valid email address.</div></div>
    <button class="btn blue" type="submit" style="width:100%;justify-content:center">Send reset code</button>
   </form>
   <div id="codeBox" style="margin-top:18px"></div>
   <form id="resetForm" novalidate style="display:none;margin-top:8px">
    <div class="field" id="f-fcode"><label for="fCode">6-digit reset code</label>
     <input id="fCode" inputmode="numeric" autocomplete="one-time-code"><div class="err">That code does not match.</div></div>
    <div class="field" id="f-fpw"><label for="fPw">New password</label>
     <input id="fPw" type="password" autocomplete="new-password">
     <div class="err">Use at least 8 characters with a letter and a number.</div></div>
    <button class="btn" type="submit" style="width:100%;justify-content:center">Set new password →</button>
   </form>
   <p class="muted small" style="text-align:center;margin-top:14px">Remembered it? <a href="login.html">Log in</a></p>`),()=>{
  let resetEmail="";
  $("#forgotForm").onsubmit=e=>{e.preventDefault();
   const email=$("#fEmail").value.trim().toLowerCase();
   if(fieldErr("femail",!validEmail(email))===false)return;
   const user=store.get("users",[]).find(u=>u.email===email);
   if(!user){toast("No account found for that email. Check it, or <a href='signup.html' style='color:#7dd3fc'>create an account</a>.","bad");return}
   const code=String(Math.floor(100000+Math.random()*900000));
   store.set("reset",{email,code,at:Date.now()});resetEmail=email;
   $("#codeBox").innerHTML=`<div style="background:var(--surface2);border-radius:12px;padding:15px">
     <b>Your reset code is ${code}</b>
     <p class="muted small">Shown here on this device for your security. It expires in 15 minutes.</p></div>`;
   $("#resetForm").style.display="block";
   toast("Reset code generated for <b>"+esc(email)+"</b>.","ok")};
  $("#resetForm").onsubmit=e=>{e.preventDefault();
   const r=store.get("reset",null),code=$("#fCode").value.trim(),pw=$("#fPw").value;
   let ok=true;
   ok=fieldErr("fcode",!r||r.email!==resetEmail||r.code!==code||Date.now()-r.at>15*60*1000)&&ok;
   ok=fieldErr("fpw",!(pw.length>=8&&/[A-Za-z]/.test(pw)&&/\d/.test(pw)))&&ok;
   if(!ok){toast("Please fix the highlighted fields.","bad");return}
   const users=store.get("users",[]),user=users.find(u=>u.email===resetEmail);
   user.salt=uid()+uid();user.hash=hashPw(pw,user.salt);
   store.set("users",users);store.set("reset",null);
   toast("Password updated — log in with your new password.","ok");
   setTimeout(()=>location.href="login.html",800)};
 });
}

/* ---------------- dashboard ---------------- */
function pageDashboard(){
 const user=currentUser();
 if(!user){mount("dashboard.html",`${pageHero("Dashboard","Your dashboard","")}
  <section><div class="wrap"><div class="empty"><div class="big">🔐</div>
   <h2>Log in to see your dashboard</h2>
   <p>Bookings, saved services, favourite plumbers and your maintenance plan live here.</p>
   <p style="margin-top:16px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
    <a class="btn" href="login.html">Log in</a><a class="btn ghost" href="signup.html">Create account</a></p>
  </div></div></section>`);return}
 let tab="upcoming";
 mount("dashboard.html",`
 ${pageHero("Dashboard","Hello, "+esc(user.name.split(" ")[0])+" 👋",
   "Manage your bookings, saved items, plan and profile — everything is stored securely on this device.")}
 <section style="padding-top:34px"><div class="wrap">
  <div class="stat-grid" id="stats"></div>
  <div class="tabs" id="tabs">
   ${[["upcoming","Upcoming bookings"],["completed","Completed"],["saved","Saved items"],
      ["plan","My plan"],["profile","Profile & security"]]
     .map(t=>`<button data-tab="${t[0]}" class="${t[0]===tab?"on":""}">${t[1]}</button>`).join("")}
   <button id="logoutBtn" style="margin-left:auto">Log out</button>
  </div>
  <div id="tabBox"></div>
 </div></section>`,()=>{
  const bookings=()=>store.get("bookings",[]);
  const saveBookings=list=>store.set("bookings",list);
  const isDone=b=>b.status==="completed"||(b.status==="confirmed"&&b.date<todayStr());
  const drawStats=()=>{
   const all=bookings();
   const up=all.filter(b=>b.status==="confirmed"&&b.date>=todayStr()).length;
   const done=all.filter(isDone).length;
   const plan=store.get("plan",null);
   $("#stats").innerHTML=`
    <div class="stat"><b>${up}</b><span class="muted small">Upcoming bookings</span></div>
    <div class="stat"><b>${done}</b><span class="muted small">Completed jobs</span></div>
    <div class="stat"><b>${favs().length+favPlumbers().length}</b><span class="muted small">Saved items</span></div>
    <div class="stat"><b>${plan?esc(plan.name.split(" ")[0]):"None"}</b><span class="muted small">Maintenance plan</span></div>`;
  };
  const bookingRow=b=>{
   const s=svcById(b.service),p=plumberById(b.plumber);
   const status=isDone(b)?"completed":b.status;
   return `<div class="booking-row">
    <img src="${img(s?s.img:"hero")}" alt="${esc(s?s.name:"")}">
    <div style="flex:1;min-width:220px">
     <b>${esc(s?s.name:b.service)}</b> <span class="status ${status}">${status}</span>
     <div class="muted small">Ref ${esc(b.ref)} · ${fmtDate(b.date)} at ${esc(b.slot)}</div>
     <div class="muted small">📍 ${esc(b.address)}, ${esc(b.area)} · 🧑‍🔧 ${p?esc(p.name):"First available"}
      · Pay by ${b.pay==="bkash"?"bKash":b.pay==="nagad"?"Nagad":esc(b.pay)}</div>
     ${status==="completed"?`<div class="rate-stars" data-rate="${b.id}" style="margin-top:4px">
       ${[1,2,3,4,5].map(n=>`<button type="button" data-star="${n}" class="${n<=(b.rating||0)?"on":""}"
         aria-label="Rate ${n} stars">★</button>`).join("")}
       <span class="muted small">${b.rating?"You rated this job "+b.rating+"/5":"Rate this job"}</span></div>`:""}
    </div>
    <div style="text-align:right">
     <div style="font-size:19px;font-weight:850">${taka(b.total)}</div>
     ${status==="confirmed"?`<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;justify-content:flex-end">
       <button class="btn small blue" data-resched="${b.id}">Reschedule</button>
       <button class="btn small ghost" data-complete="${b.id}">Mark completed</button>
       <button class="btn small ghost" data-cancel="${b.id}" style="color:var(--bad);border-color:var(--bad)">Cancel</button></div>`:""}
     ${status==="completed"?`<a class="btn small" href="booking.html?service=${b.service}" style="margin-top:8px">Book again</a>`:""}
    </div></div>`;
  };
  const bindBookingActions=()=>{
   $$("[data-cancel]").forEach(btn=>btn.onclick=()=>{
     const list=bookings(),b=list.find(x=>x.id===btn.dataset.cancel);
     if(b){b.status="cancelled";saveBookings(list);
       toast("Booking <b>"+esc(b.ref)+"</b> cancelled. No charge — hope to see you soon.","ok");draw()}});
   $$("[data-complete]").forEach(btn=>btn.onclick=()=>{
     const list=bookings(),b=list.find(x=>x.id===btn.dataset.complete);
     if(b){b.status="completed";saveBookings(list);
       toast("Job marked completed — thank you! You can rate it under Completed.","ok");tab="completed";draw()}});
   $$("[data-resched]").forEach(btn=>btn.onclick=()=>{
     const list=bookings(),b=list.find(x=>x.id===btn.dataset.resched);if(!b)return;
     const bg=document.createElement("div");bg.className="modal-bg";
     bg.innerHTML=`<div class="modal"><h3 style="margin-bottom:6px">Reschedule ${esc(b.ref)}</h3>
      <p class="muted small" style="margin-bottom:16px">Currently ${fmtDate(b.date)} at ${esc(b.slot)}. Pick a new date and window — price and promo stay the same.</p>
      <div class="field"><label for="rsDate">New date</label>
       <input type="date" id="rsDate" min="${todayStr()}" value="${b.date}"></div>
      <label>Arrival window</label><div class="slot-grid" id="rsSlots" style="margin-bottom:18px"></div>
      <div style="display:flex;gap:11px;flex-wrap:wrap">
       <button class="btn" id="rsSave">Save new slot</button>
       <button class="btn ghost" id="rsClose">Keep original</button></div></div>`;
     document.body.appendChild(bg);
     let slot=b.slot;
     const drawSlots=()=>{const d=$("#rsDate").value;
       $("#rsSlots").innerHTML=SLOTS.map(s=>{const full=slotFull(d,s)&&!(d===b.date&&s===b.slot);
         return `<button type="button" class="slot ${slot===s?"on":""}" data-rslot="${s}" ${full?"disabled":""}>${s}${full?" · Full":""}</button>`}).join("");
       $$("[data-rslot]").forEach(x=>x.onclick=()=>{slot=x.dataset.rslot;drawSlots()})};
     drawSlots();
     $("#rsDate").onchange=drawSlots;
     $("#rsClose").onclick=()=>bg.remove();
     bg.onclick=e=>{if(e.target===bg)bg.remove()};
     $("#rsSave").onclick=()=>{
       const d=$("#rsDate").value;
       if(!d||d<todayStr()){toast("Please pick a future date.","bad");return}
       b.date=d;b.slot=slot;saveBookings(list);bg.remove();
       toast("Booking <b>"+esc(b.ref)+"</b> moved to "+fmtDate(d)+" at "+esc(slot)+".","ok");draw()};
   });
   $$("[data-rate]").forEach(box=>box.querySelectorAll("[data-star]").forEach(star=>
     star.onclick=()=>{
       const list=bookings(),b=list.find(x=>x.id===box.dataset.rate);
       if(b){b.rating=+star.dataset.star;saveBookings(list);
         toast("Thanks for rating this job <b>"+b.rating+"/5</b> ★","ok");draw()}}));
  };
  function draw(){
   drawStats();
   $$("#tabs [data-tab]").forEach(b=>b.classList.toggle("on",b.dataset.tab===tab));
   const box=$("#tabBox"),all=bookings();
   if(tab==="upcoming"||tab==="completed"){
    const list=all.filter(b=>tab==="upcoming"
      ?b.status==="confirmed"&&b.date>=todayStr():isDone(b));
    const cancelled=all.filter(b=>b.status==="cancelled");
    box.innerHTML=(list.length?list.map(bookingRow).join(""):
      `<div class="empty"><div class="big">${tab==="upcoming"?"📅":"🧰"}</div>
       <h3>${tab==="upcoming"?"No upcoming bookings":"No completed jobs yet"}</h3>
       <p>${tab==="upcoming"?"Book a service and it will appear here with reschedule and cancel options."
         :"Finished jobs land here, ready to rate and rebook."}</p>
       <p style="margin-top:14px"><a class="btn" href="booking.html">Book a plumber →</a></p></div>`)
     +(tab==="upcoming"&&cancelled.length?
       `<h3 style="margin:26px 0 14px">Cancelled</h3>`+cancelled.map(bookingRow).join(""):"")
     +(all.length?`<p style="margin-top:18px"><button class="btn small blue" id="csvBtn">⬇ Export bookings as CSV</button></p>`:"");
    bindBookingActions();
    const csv=$("#csvBtn");if(csv)csv.onclick=()=>{
      const rows=[["Reference","Service","Date","Slot","Area","Plumber","Payment","Total (BDT)","Status","Rating"],
       ...all.map(b=>{const s=svcById(b.service),p=plumberById(b.plumber);
         return [b.ref,s?s.name:b.service,b.date,b.slot,b.area,p?p.name:"First available",
           b.pay,b.total,isDone(b)?"completed":b.status,b.rating||""]})];
      const text=rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(",")).join("\n");
      const a=document.createElement("a");
      a.href=URL.createObjectURL(new Blob([text],{type:"text/csv"}));
      a.download="flowfix-bookings.csv";a.click();URL.revokeObjectURL(a.href);
      toast("Bookings exported as <b>flowfix-bookings.csv</b>.","ok")};
   }
   else if(tab==="saved"){
    const svcs=SERVICES.filter(s=>favs().includes(s.id));
    const plumbs=PLUMBERS.filter(p=>favPlumbers().includes(p.id));
    box.innerHTML=`<h3 style="margin-bottom:16px">Saved services</h3>
     ${svcs.length?`<div class="grid g3">${svcs.map(svcCard).join("")}</div>`
       :`<p class="muted">Nothing saved yet — tap the ♡ on any <a href="services.html">service</a> to keep it here.</p>`}
     <h3 style="margin:30px 0 16px">Saved plumbers</h3>
     ${plumbs.length?`<div class="grid g4">${plumbs.map(plumberCard).join("")}</div>`
       :`<p class="muted">No favourite plumbers yet — browse <a href="plumbers.html">our plumbers</a> and tap ♡.</p>`}`;
    bindFavs(box);bindFavPlumbers(box);
    box.querySelectorAll("[data-fav],[data-favp]").forEach(b=>
      b.addEventListener("click",()=>setTimeout(draw,60)));
   }
   else if(tab==="plan"){
    const plan=store.get("plan",null);
    box.innerHTML=plan?`<div class="card" style="max-width:560px"><div class="pad">
      <span class="chip">Active plan</span>
      <h3 style="font-size:24px;margin:10px 0 4px">${esc(plan.name)}</h3>
      <p class="muted">Billing: ${esc(plan.cycle)} · ${taka(plan.price)} per ${plan.cycle==="monthly"?"month":plan.cycle==="quarterly"?"quarter":"year"}
       · Started ${fmtDate(plan.since)}</p>
      <p class="muted small" style="margin:12px 0">Preventive visits are scheduled automatically and repair discounts apply at checkout. Our team calls before each visit to confirm a time that suits you.</p>
      <div style="display:flex;gap:11px;flex-wrap:wrap">
       <a class="btn small blue" href="plans.html">Change plan</a>
       <button class="btn small ghost" id="cancelPlan" style="color:var(--bad);border-color:var(--bad)">Cancel plan</button></div>
     </div></div>`
     :`<div class="empty"><div class="big">🛡</div><h3>No maintenance plan yet</h3>
       <p>Preventive visits, geyser care and repair discounts from ৳799/month.</p>
       <p style="margin-top:14px"><a class="btn" href="plans.html">Explore plans →</a></p></div>`;
    const cp=$("#cancelPlan");if(cp)cp.onclick=()=>{store.set("plan",null);
      toast("Your maintenance plan has been cancelled. You can restart anytime.","ok");draw()};
   }
   else{
    box.innerHTML=`<div class="split">
     <div class="card"><div class="pad">
      <h3 style="margin-bottom:16px">Profile</h3>
      <form id="profileForm" novalidate>
       <div class="field" id="f-pname"><label for="pName">Full name</label>
        <input id="pName" value="${esc(user.name)}" autocomplete="name">
        <div class="err">Please enter your name.</div></div>
       <div class="field"><label>Email</label><input value="${esc(user.email)}" disabled>
        <p class="muted small" style="margin-top:5px">Email is your login ID and cannot be changed here.</p></div>
       <div class="field" id="f-pphone"><label for="pPhone">Mobile number</label>
        <input id="pPhone" value="${esc(user.phone||"")}" autocomplete="tel" inputmode="tel">
        <div class="err">Enter a valid Bangladeshi mobile.</div></div>
       <button class="btn" type="submit">Save profile</button>
      </form></div></div>
     <div class="card"><div class="pad">
      <h3 style="margin-bottom:16px">Change password</h3>
      <form id="pwForm" novalidate>
       <div class="field" id="f-curpw"><label for="curPw">Current password</label>
        <input id="curPw" type="password" autocomplete="current-password">
        <div class="err">Current password is incorrect.</div></div>
       <div class="field" id="f-newpw"><label for="newPw">New password</label>
        <input id="newPw" type="password" autocomplete="new-password">
        <div class="err">Use at least 8 characters with a letter and a number.</div></div>
       <button class="btn blue" type="submit">Update password</button>
      </form>
      <p class="muted small" style="margin-top:16px">Member since ${fmtDate((user.createdAt||todayStr()).slice(0,10))}.
       Your password is stored only as a salted hash in this browser.</p>
     </div></div></div>`;
    $("#profileForm").onsubmit=e=>{e.preventDefault();
      const name=$("#pName").value.trim(),phone=$("#pPhone").value.trim();
      let ok=true;
      ok=fieldErr("pname",name.length<3)&&ok;
      ok=fieldErr("pphone",!validPhone(phone))&&ok;
      if(!ok){toast("Please fix the highlighted fields.","bad");return}
      const users=store.get("users",[]),u=users.find(x=>x.email===user.email);
      u.name=name;u.phone=phone;user.name=name;user.phone=phone;store.set("users",users);
      toast("Profile saved.","ok")};
    $("#pwForm").onsubmit=e=>{e.preventDefault();
      const cur=$("#curPw").value,nw=$("#newPw").value;
      let ok=true;
      ok=fieldErr("curpw",hashPw(cur,user.salt)!==user.hash)&&ok;
      ok=fieldErr("newpw",!(nw.length>=8&&/[A-Za-z]/.test(nw)&&/\d/.test(nw)))&&ok;
      if(!ok){toast("Please fix the highlighted fields.","bad");return}
      const users=store.get("users",[]),u=users.find(x=>x.email===user.email);
      u.salt=uid()+uid();u.hash=hashPw(nw,u.salt);user.salt=u.salt;user.hash=u.hash;
      store.set("users",users);e.target.reset();
      toast("Password updated successfully.","ok")};
   }
  }
  $$("#tabs [data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;draw()});
  $("#logoutBtn").onclick=()=>{store.set("session",null);
    toast("Logged out. See you soon!","ok");setTimeout(()=>location.href="index.html",600)};
  draw();
 });
}

/* ---------------- 404 + router ---------------- */
function page404(){
 mount("404.html",`${pageHero("404","This pipe leads nowhere","The page you are looking for may have moved, or the link is broken.")}
 <section><div class="wrap"><div class="empty"><div class="big">🚰</div>
  <h2>Page not found</h2>
  <p>Head back home, browse services, or book a plumber — that part definitely works.</p>
  <p style="margin-top:16px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
   <a class="btn" href="index.html">Go home</a>
   <a class="btn ghost" href="services.html">Browse services</a>
   <a class="btn ghost" href="booking.html">Book a plumber</a></p>
 </div></div></section>`,()=>{});
}
const ROUTES={"index.html":pageHome,"":pageHome,"services.html":pageServices,
 "service.html":pageService,"plumbers.html":pagePlumbers,"booking.html":pageBooking,
 "checkout.html":pageCheckout,"plans.html":pagePlans,"areas.html":pageAreas,
 "about.html":pageAbout,"contact.html":pageContact,"faq.html":pageFaq,
 "blog.html":pageBlog,"article.html":pageArticle,"login.html":pageLogin,
 "signup.html":pageSignup,"forgot.html":pageForgot,"dashboard.html":pageDashboard,
 "404.html":page404};
const pageName=location.pathname.split("/").pop()||"index.html";
(ROUTES[pageName]||page404)();
