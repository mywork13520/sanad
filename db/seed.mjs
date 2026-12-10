import { scryptSync, randomBytes } from "node:crypto";

export const PASSWORD = "Sanad1234";

export function hash(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = rng(20261210);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const int = (min, max) => Math.floor(rand() * (max - min + 1)) + min;
const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000);
const dateOnly = (d) => new Date(d).toISOString().slice(0, 10);

async function bulk(client, table, cols, rows, chunk = 200) {
  for (let i = 0; i < rows.length; i += chunk) {
    const slice = rows.slice(i, i + chunk);
    const params = [];
    const tuples = slice.map((row) => {
      const placeholders = row.map((_, c) => `$${params.length + c + 1}`);
      params.push(...row);
      return `(${placeholders.join(",")})`;
    });
    await client.query(`INSERT INTO ${table} (${cols.join(",")}) VALUES ${tuples.join(",")}`, params);
  }
}

const USERS = [
  ["Omar Salah", "عمر صلاح", "admin@sanad.app", "admin", "#0f766e", "+20 100 220 1180"],
  ["Mona Adel", "منى عادل", "mona@sanad.app", "dispatcher", "#7c3aed", "+20 100 220 1181"],
  ["Karim Fathy", "كريم فتحي", "karim@sanad.app", "technician", "#b45309", "+20 100 220 1182"],
  ["Hassan Ibrahim", "حسن إبراهيم", "hassan@sanad.app", "technician", "#0369a1", "+20 100 220 1183"],
  ["Youssef Nabil", "يوسف نبيل", "youssef@sanad.app", "technician", "#be123c", "+20 100 220 1184"],
  ["Salma Mostafa", "سلمى مصطفى", "salma@sanad.app", "technician", "#4d7c0f", "+20 100 220 1185"],
];

const CUSTOMERS = [
  {
    en: "Nile Textiles", ar: "النيل للغزل والنسيج", c_en: "Hala Kamal", c_ar: "هالة كمال",
    phone: "+20 2 2456 8810", email: "facilities@niletextiles.com", city_en: "Cairo", city_ar: "القاهرة",
    sites: [
      { en: "Mahalla Plant", ar: "مصنع المحلة", city_en: "Gharbia", city_ar: "الغربية", addr_en: "Industrial Zone B, Mahalla", addr_ar: "المنطقة الصناعية ب، المحلة",
        assets: [
          ["Compressor", "Air compressor 75 kW", "ضاغط هواء ٧٥ كيلوواط", "Atlas Copco", "GA 75", "high"],
          ["Boiler", "Steam boiler 2 t/h", "غلاية بخار ٢ طن/ساعة", "Viessmann", "VITOMAX 200", "critical"],
        ] },
      { en: "Dye House", ar: "مبنى الصباغة", city_en: "Gharbia", city_ar: "الغربية", addr_en: "Plant road 4, Mahalla", addr_ar: "طريق المصنع ٤، المحلة",
        assets: [
          ["Pump", "Dye transfer pump", "مضخة نقل الصبغة", "Grundfos", "CR 20-4", "high"],
          ["HVAC", "Rooftop chiller 120 TR", "شيلر سطحي ١٢٠ طن تبريد", "Carrier", "30XA-252", "high"],
        ] },
    ],
  },
  {
    en: "Cairo Medical Center", ar: "مركز القاهرة الطبي", c_en: "Dr. Sherif Amin", c_ar: "د. شريف أمين",
    phone: "+20 2 2683 4400", email: "engineering@cairomedical.com", city_en: "Cairo", city_ar: "القاهرة",
    sites: [
      { en: "Nasr City Hospital", ar: "مستشفى مدينة نصر", city_en: "Cairo", city_ar: "القاهرة", addr_en: "12 Abbas El Akkad St, Nasr City", addr_ar: "١٢ شارع عباس العقاد، مدينة نصر",
        assets: [
          ["Power", "UPS 200 kVA", "يو بي إس ٢٠٠ كيلو فولت أمبير", "Schneider", "Galaxy VS", "critical"],
          ["Generator", "Standby generator 500 kVA", "مولد احتياطي ٥٠٠ كيلو فولت أمبير", "Caterpillar", "C15", "critical"],
          ["HVAC", "Operating theatre AHU", "وحدة هواء غرفة العمليات", "Trane", "CLCP-12", "critical"],
        ] },
      { en: "Maadi Clinic", ar: "عيادة المعادي", city_en: "Cairo", city_ar: "القاهرة", addr_en: "9 Road 231, Maadi", addr_ar: "٩ شارع ٢٣١، المعادي",
        assets: [
          ["Refrigeration", "Vaccine cold room", "غرفة تبريد اللقاحات", "Bitzer", "4FE-25", "critical"],
          ["Elevator", "Passenger elevator 8 stops", "مصعد ركاب ٨ أدوار", "Otis", "GeN2", "medium"],
        ] },
    ],
  },
  {
    en: "Delta Foods", ar: "دلتا للأغذية", c_en: "Mostafa Ragab", c_ar: "مصطفى رجب",
    phone: "+20 2 3830 7712", email: "maintenance@deltafoods.com", city_en: "6th of October", city_ar: "٦ أكتوبر",
    sites: [
      { en: "October Factory", ar: "مصنع أكتوبر", city_en: "6th of October", city_ar: "٦ أكتوبر", addr_en: "Plot 118, Industrial Zone 3", addr_ar: "قطعة ١١٨، المنطقة الصناعية ٣",
        assets: [
          ["Refrigeration", "Ammonia rack freezer", "وحدة تجميد أمونيا", "Bitzer", "OSKA-8591", "critical"],
          ["Compressor", "Process air compressor", "ضاغط هواء للعملية", "Kaeser", "CSD 105", "high"],
          ["Boiler", "Steam boiler 1.5 t/h", "غلاية بخار ١.٥ طن/ساعة", "Bosch", "UL-S", "high"],
        ] },
      { en: "Obour Warehouse", ar: "مخزن العبور", city_en: "Obour", city_ar: "العبور", addr_en: "Warehouse 22, Obour City", addr_ar: "مخزن ٢٢، مدينة العبور",
        assets: [
          ["Material Handling", "Reach truck forklift", "رافعة شوكية", "Toyota", "BT Reflex", "medium"],
          ["Fire Safety", "Fire alarm panel", "لوحة إنذار حريق", "Honeywell", "NFXI-16", "critical"],
        ] },
    ],
  },
  {
    en: "Giza Towers Facilities", ar: "أبراج الجيزة", c_en: "Nadia Fouad", c_ar: "نادية فؤاد",
    phone: "+20 2 3749 2205", email: "ops@gizatowers.com", city_en: "Giza", city_ar: "الجيزة",
    sites: [
      { en: "Tower A", ar: "برج أ", city_en: "Giza", city_ar: "الجيزة", addr_en: "Nile Corniche, Giza", addr_ar: "كورنيش النيل، الجيزة",
        assets: [
          ["Elevator", "Elevator bank 1", "مجموعة مصاعد ١", "KONE", "MonoSpace", "high"],
          ["HVAC", "Centrifugal chiller 300 TR", "شيلر طرد مركزي ٣٠٠ طن", "York", "YK-300", "high"],
        ] },
      { en: "Tower B", ar: "برج ب", city_en: "Giza", city_ar: "الجيزة", addr_en: "Nile Corniche, Giza", addr_ar: "كورنيش النيل، الجيزة",
        assets: [
          ["Pump", "Domestic water booster", "مضخة تقوية مياه", "Grundfos", "Hydro MPC", "high"],
          ["Fire Safety", "Fire pump set", "طقم مضخات حريق", "Fairbanks Morse", "FM-750", "critical"],
        ] },
    ],
  },
  {
    en: "Alexandria Port Logistics", ar: "لوجستيات ميناء الإسكندرية", c_en: "Tarek El Sayed", c_ar: "طارق السيد",
    phone: "+20 3 4802 660", email: "yard@ap-logistics.com", city_en: "Alexandria", city_ar: "الإسكندرية",
    sites: [
      { en: "Dekheila Yard", ar: "ساحة الدخيلة", city_en: "Alexandria", city_ar: "الإسكندرية", addr_en: "Gate 4, Dekheila Port", addr_ar: "بوابة ٤، ميناء الدخيلة",
        assets: [
          ["Material Handling", "Container handler", "مناول حاويات", "Kalmar", "DRG450", "high"],
          ["Generator", "Yard generator 250 kVA", "مولد الساحة ٢٥٠ كيلو فولت أمبير", "Perkins", "1106A-70TAG", "medium"],
        ] },
    ],
  },
  {
    en: "Sahara Cement", ar: "صحارى للأسمنت", c_en: "Eng. Amr Helmy", c_ar: "م. عمرو حلمي",
    phone: "+20 82 228 5510", email: "plant@saharacement.com", city_en: "Beni Suef", city_ar: "بني سويف",
    sites: [
      { en: "Line 2 Plant", ar: "مصنع الخط الثاني", city_en: "Beni Suef", city_ar: "بني سويف", addr_en: "Kilometre 14, Eastern Desert Road", addr_ar: "كيلومتر ١٤، الطريق الصحراوي الشرقي",
        assets: [
          ["Compressor", "Cement mill compressor", "ضاغط طواحين الأسمنت", "Atlas Copco", "GA 160", "critical"],
          ["Power", "MV switchgear panel", "لوحة توزيع متوسط الجهد", "ABB", "UniGear", "critical"],
          ["Pump", "Slurry pump", "مضخة الطفلة", "Metso", "HR-250", "high"],
        ] },
    ],
  },
  {
    en: "Nour Pharmacies", ar: "صيدليات نور", c_en: "Rania Sobhy", c_ar: "رانيا صبحي",
    phone: "+20 2 2524 1188", email: "branches@nourpharmacy.com", city_en: "Cairo", city_ar: "القاهرة",
    sites: [
      { en: "Heliopolis Branch", ar: "فرع مصر الجديدة", city_en: "Cairo", city_ar: "القاهرة", addr_en: "45 Baghdad St, Heliopolis", addr_ar: "٤٥ شارع بغداد، مصر الجديدة",
        assets: [
          ["Refrigeration", "Medicine refrigerator", "ثلاجة الأدوية", "Liebherr", "MKv 3910", "critical"],
          ["HVAC", "Split AC 5 HP", "تكييف سبليت ٥ حصان", "LG", "NV60", "low"],
        ] },
      { en: "Zamalek Branch", ar: "فرع الزمالك", city_en: "Cairo", city_ar: "القاهرة", addr_en: "18 Brazil St, Zamalek", addr_ar: "١٨ شارع البرازيل، الزمالك",
        assets: [["Refrigeration", "Medicine refrigerator", "ثلاجة الأدوية", "Liebherr", "MKv 3910", "critical"]] },
    ],
  },
  {
    en: "Masr Insurance HQ", ar: "مقر مصر للتأمين", c_en: "Wael Adel", c_ar: "وائل عادل",
    phone: "+20 2 2391 7070", email: "admin@masrinsurance.com", city_en: "Cairo", city_ar: "القاهرة",
    sites: [
      { en: "Downtown HQ", ar: "المقر الرئيسي", city_en: "Cairo", city_ar: "القاهرة", addr_en: "7 El Alfy St, Downtown", addr_ar: "٧ شارع الألفي، وسط البلد",
        assets: [
          ["HVAC", "Chiller plant 180 TR", "محطة تبريد ١٨٠ طن", "Carrier", "30RB-180", "high"],
          ["Fire Safety", "Addressable fire panel", "لوحة إنذار معنونة", "Honeywell", "FS-1200", "critical"],
          ["Elevator", "Service elevator", "مصعد خدمة", "Schindler", "3300", "medium"],
        ] },
    ],
  },
];

const PARTS = [
  ["PRT-1001", "Compressor oil 20 L", "زيت ضاغط ٢٠ لتر", "Lubricants", 18, 8, 2850, "can", "جركن"],
  ["PRT-1002", "Air filter element", "فلتر هواء", "Filters", 6, 10, 940, "piece", "قطعة"],
  ["PRT-1003", "Oil filter element", "فلتر زيت", "Filters", 24, 10, 620, "piece", "قطعة"],
  ["PRT-1004", "V-belt SPB 2360", "سير SPB 2360", "Belts", 12, 6, 480, "piece", "قطعة"],
  ["PRT-1005", "Bearing 6308 2RS", "رولمان بلي 6308", "Bearings", 4, 8, 310, "piece", "قطعة"],
  ["PRT-1006", "Refrigerant R410A 11 kg", "فريون R410A ١١ كجم", "Refrigerants", 9, 4, 4100, "cylinder", "أسطوانة"],
  ["PRT-1007", "Contactor 40 A 3-pole", "كونتاكتور ٤٠ أمبير", "Electrical", 15, 6, 890, "piece", "قطعة"],
  ["PRT-1008", "Fuse link 63 A", "فيوز ٦٣ أمبير", "Electrical", 40, 15, 120, "piece", "قطعة"],
  ["PRT-1009", "Pump mechanical seal", "سيل ميكانيكي للمضخة", "Seals", 3, 5, 1750, "set", "طقم"],
  ["PRT-1010", "Gasket set DN80", "طقم جوانات DN80", "Seals", 11, 5, 430, "set", "طقم"],
  ["PRT-1011", "Temperature sensor PT100", "حساس حرارة PT100", "Sensors", 7, 4, 1250, "piece", "قطعة"],
  ["PRT-1012", "Hydraulic hose 1/2 inch", "خرطوم هيدروليك ١/٢ بوصة", "Hoses", 2, 6, 980, "metre", "متر"],
  ["PRT-1013", "Elevator door roller", "بكرة باب المصعد", "Elevator", 16, 8, 540, "piece", "قطعة"],
  ["PRT-1014", "Fire alarm detector", "كاشف إنذار حريق", "Fire", 5, 6, 1480, "piece", "قطعة"],
];

const PROBLEMS = {
  HVAC: [["Chiller not holding setpoint", "الشيلر لا يحافظ على درجة الحرارة"], ["Water leaking from AHU drain pan", "تسريب مياه من مصرف وحدة الهواء"], ["Condenser fan making noise", "صوت عالٍ من مروحة الكوندنسر"]],
  Compressor: [["Compressor tripping on high temperature", "الضاغط يفصل بسبب ارتفاع الحرارة"], ["Low discharge pressure", "ضغط الطرد منخفض"], ["Oil carry-over in the air line", "تسريب زيت في خط الهواء"]],
  Generator: [["Generator failing weekly test start", "المولد لا يبدأ في الاختبار الأسبوعي"], ["Coolant leak at the radiator", "تسريب مبرد من الرادياتير"], ["Battery charger alarm", "إنذار شاحن البطارية"]],
  Elevator: [["Elevator stopping between floors", "المصعد يتوقف بين الأدوار"], ["Door closing too fast", "الباب يغلق بسرعة زائدة"], ["Leveling fault on floor 6", "خطأ في التسوية عند الدور السادس"]],
  Pump: [["Pump losing pressure", "المضخة تفقد الضغط"], ["Mechanical seal leaking", "تسريب من السيل الميكانيكي"], ["Abnormal vibration on the coupling", "اهتزاز غير طبيعي عند الوصلة"]],
  "Fire Safety": [["Fire panel showing zone fault", "لوحة الإنذار تُظهر عطلًا في منطقة"], ["Detector in false alarm", "كاشف يعطي إنذارًا كاذبًا"], ["Fire pump not building pressure", "مضخة الحريق لا تبني ضغطًا"]],
  Power: [["UPS on bypass after transfer test", "اليو بي إس على الخط الالتفافي بعد اختبار التحويل"], ["Battery string voltage low", "جهد بطاريات منخفض"], ["Breaker tripping under load", "القاطع يفصل تحت الحمل"]],
  "Material Handling": [["Forklift hydraulic lift slow", "رفع الرافعة الهيدروليكي بطيء"], ["Horn and lights not working", "الكلاكس والأنوار لا تعمل"], ["Battery not holding charge", "البطارية لا تحتفظ بالشحن"]],
  Refrigeration: [["Cold room drifting above temperature", "غرفة التبريد ترتفع عن درجة الحرارة"], ["Ice build-up on the evaporator", "تراكم ثلج على المبخر"], ["Compressor short cycling", "الضاغط يعمل ويتوقف بسرعة"]],
  Boiler: [["Boiler lockout on flame failure", "الغلاية تتوقف بسبب فقدان اللهب"], ["Low water level alarm", "إنذار انخفاض منسوب المياه"], ["Steam pressure unstable", "ضغط البخار غير مستقر"]],
};

const PM_TITLES = [
  ["Quarterly preventive service", "صيانة وقائية ربع سنوية"],
  ["Monthly inspection round", "جولة فحص شهرية"],
  ["Semi-annual overhaul", "عمرة نصف سنوية"],
  ["Annual safety and load test", "اختبار سلامة وحمل سنوي"],
];

const DESCRIPTIONS = [
  ["Reported by the site supervisor during the morning round. Access is through the service gate, security pass needed.", "أبلغ عنها مشرف الموقع خلال الجولة الصباحية. الدخول من بوابة الخدمة ويحتاج تصريح أمني."],
  ["The unit has been running outside normal readings for two days. Please check the log book on site.", "الوحدة تعمل بقراءات غير طبيعية منذ يومين. يُرجى مراجعة سجل التشغيل في الموقع."],
  ["Customer asked for a same-day visit if possible; the area serves production around the clock.", "العميل طلب زيارة في نفس اليوم إن أمكن، والمنطقة تخدم الإنتاج على مدار الساعة."],
  ["Follow-up from the last visit: the temporary fix held, the permanent part is now in stock.", "متابعة من الزيارة السابقة: الإصلاح المؤقت صمد، والقطعة الدائمة متاحة الآن بالمخزن."],
];

const RESOLUTIONS = [
  ["Replaced the failed contactor, checked the control circuit and ran the unit under load for 40 minutes.", "تم استبدال الكونتاكتور التالف وفحص دائرة التحكم وتشغيل الوحدة تحت الحمل ٤٠ دقيقة."],
  ["Cleaned the coil, recharged refrigerant to the nameplate charge and confirmed the temperature drop.", "تم تنظيف الكويل وإعادة شحن الفريون حسب لوحة البيانات والتأكد من انخفاض الحرارة."],
  ["Tightened the gland packing, replaced the mechanical seal and tested for leaks at working pressure.", "تم ربط الحشو واستبدال السيل الميكانيكي واختبار التسريب عند ضغط التشغيل."],
  ["Reset the panel, cleared the faulty detector, replaced the device and walked the zone in test mode.", "تم إعادة ضبط اللوحة وإزالة الكاشف التالف واستبداله واختبار المنطقة في وضع الاختبار."],
  ["Adjusted belt tension, greased the bearings and recorded the new vibration readings.", "تم ضبط شد السير وتشحيم الرولمانات وتسجيل قراءات الاهتزاز الجديدة."],
  ["Found a loose terminal on the main feed, re-terminated it and re-torqued all connections.", "تم العثور على طرف مفكوك في التغذية الرئيسية وإعادة توصيله وربط جميع الأطراف بالعزم المطلوب."],
];

const TASK_TEMPLATES = {
  corrective: [["Isolate the unit and lock out power", "عزل الوحدة وفصل الكهرباء"], ["Diagnose the fault and record readings", "تشخيص العطل وتسجيل القراءات"], ["Replace the faulty part", "استبدال القطعة التالفة"], ["Test run and confirm normal operation", "تشغيل تجريبي والتأكد من العمل الطبيعي"]],
  preventive: [["Clean filters and coils", "تنظيف الفلاتر والكويلات"], ["Check belts, couplings and bearings", "فحص السيور والوصلات والرولمانات"], ["Lubricate moving parts", "تشحيم الأجزاء المتحركة"], ["Record readings in the service log", "تسجيل القراءات في سجل الخدمة"]],
  inspection: [["Visual inspection of the unit", "فحص بصري للوحدة"], ["Test safety devices and interlocks", "اختبار أجهزة الأمان والترابط"], ["Check electrical connections", "فحص التوصيلات الكهربائية"], ["Write the inspection report", "كتابة تقرير الفحص"]],
};

export async function seed(client) {
  await client.query("BEGIN");

  await bulk(client, "tenants", ["id", "name", "slug", "timezone", "currency"], [
    [1, "Sanad Facilities Services", "sanad", "Africa/Cairo", "EGP"],
  ]);

  const userRows = USERS.map((u, i) => [i + 1, 1, u[0], u[1], u[2], u[3], hash(PASSWORD), u[5], u[4], true]);
  await bulk(client, "users", ["id", "tenant_id", "name_en", "name_ar", "email", "role", "password_hash", "phone", "avatar_color", "active"], userRows);
  const techIds = [3, 4, 5, 6];
  const dispatcherId = 2;
  const adminId = 1;

  await bulk(client, "sla_policies", ["id", "tenant_id", "priority", "response_minutes", "resolution_minutes"], [
    [1, 1, "urgent", 60, 480],
    [2, 1, "high", 240, 1440],
    [3, 1, "normal", 480, 4320],
    [4, 1, "low", 1440, 7200],
  ]);

  const partRows = PARTS.map((p, i) => [i + 1, 1, p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8]]);
  await bulk(client, "parts", ["id", "tenant_id", "sku", "name_en", "name_ar", "category", "stock", "min_stock", "unit_price", "unit_en", "unit_ar"], partRows);

  const customerRows = [];
  const siteRows = [];
  const assetRows = [];
  const assetList = [];
  let siteId = 0;
  let assetId = 0;

  CUSTOMERS.forEach((c, ci) => {
    const customerId = ci + 1;
    customerRows.push([customerId, 1, c.en, c.ar, c.c_en, c.c_ar, c.phone, c.email, c.city_en, c.city_ar]);
    c.sites.forEach((s) => {
      siteId += 1;
      siteRows.push([siteId, 1, customerId, s.en, s.ar, s.addr_en, s.addr_ar, s.city_en, s.city_ar]);
      s.assets.forEach((a) => {
        assetId += 1;
        const code = `AS-${String(assetId).padStart(4, "0")}`;
        const installed = dateOnly(hoursAgo(int(400, 2400)));
        const warranty = dateOnly(hoursAgo(-int(60, 1200)));
        const status = rand() < 0.07 ? "down" : "operational";
        const serial = `${a[3].slice(0, 2).toUpperCase()}-${int(100000, 999999)}`;
        assetRows.push([assetId, 1, siteId, code, a[1], a[2], a[0], a[3], a[4], serial, installed, warranty, status, a[5]]);
        assetList.push({ id: assetId, siteId, customerId, category: a[0], name_en: a[1], name_ar: a[2], code, criticality: a[5] });
      });
    });
  });

  await bulk(client, "customers", ["id", "tenant_id", "name_en", "name_ar", "contact_en", "contact_ar", "phone", "email", "city_en", "city_ar"], customerRows);
  await bulk(client, "sites", ["id", "tenant_id", "customer_id", "name_en", "name_ar", "address_en", "address_ar", "city_en", "city_ar"], siteRows);
  await bulk(client, "assets", ["id", "tenant_id", "site_id", "code", "name_en", "name_ar", "category", "brand", "model", "serial", "installed_on", "warranty_until", "status", "criticality"], assetRows);

  const pmRows = [];
  const pmAssets = assetList.filter((a) => a.criticality !== "low").slice(0, 18);
  pmAssets.forEach((a, i) => {
    const freq = pick([30, 90, 90, 180, 365]);
    const lastDone = new Date(Date.now() - int(Math.floor(freq * 0.55), Math.floor(freq * 1.15)) * 86400000);
    const nextDue = new Date(lastDone.getTime() + freq * 86400000);
    const title = pick(PM_TITLES);
    pmRows.push([i + 1, 1, a.id, title[0], title[1], freq, dateOnly(lastDone), dateOnly(nextDue), a.criticality === "critical" ? "high" : pick(["normal", "normal", "high"]), pick(techIds), true]);
  });
  await bulk(client, "pm_schedules", ["id", "tenant_id", "asset_id", "title_en", "title_ar", "frequency_days", "last_done_on", "next_due_on", "priority", "assignee_id", "active"], pmRows);

  const orders = [];
  for (let i = 0; i < 64; i++) {
    const asset = pick(assetList);
    const problems = PROBLEMS[asset.category] ?? PROBLEMS.HVAC;
    const roll = rand();
    const type = roll < 0.6 ? "corrective" : roll < 0.86 ? "preventive" : "inspection";
    const title = type === "corrective" ? pick(problems) : pick(PM_TITLES);
    const priority = type === "corrective" ? pick(["urgent", "high", "high", "normal", "normal", "low"]) : pick(["normal", "normal", "high", "low"]);
    const createdHoursAgo = i < 16 ? int(1, 160) : int(160, 2880);
    const createdAt = hoursAgo(createdHoursAgo);
    const slaHours = priority === "urgent" ? 8 : priority === "high" ? 24 : priority === "normal" ? 72 : 120;
    let slaDue = new Date(createdAt.getTime() + slaHours * 3600000);

    let status;
    if (createdHoursAgo < 24) status = pick(["new", "scheduled", "in_progress", "in_progress", "on_hold"]);
    else if (createdHoursAgo < 96) status = pick(["in_progress", "scheduled", "done", "done", "on_hold"]);
    else status = rand() < 0.94 ? "done" : "cancelled";

    const assignee = status === "new" ? null : pick(techIds);
    let startedAt = null;
    let completedAt = null;
    if (["in_progress", "on_hold", "done"].includes(status)) {
      startedAt = new Date(createdAt.getTime() + int(1, 20) * 3600000);
      if (startedAt > new Date()) startedAt = new Date(createdAt.getTime() + 3600000);
    }
    if (status === "done") {
      completedAt = new Date((startedAt ?? createdAt).getTime() + int(2, 40) * 3600000);
      if (completedAt > new Date()) completedAt = new Date(Date.now() - int(1, 6) * 3600000);
      if (rand() < 0.18) completedAt = new Date(slaDue.getTime() + int(2, 20) * 3600000);
    }

    orders.push({
      asset, type, title, priority, createdAt, slaDue, status, assignee, startedAt, completedAt,
      description: pick(DESCRIPTIONS),
      resolution: status === "done" ? pick(RESOLUTIONS) : null,
      createdBy: rand() < 0.5 ? dispatcherId : adminId,
      scheduledFor: status === "scheduled" ? new Date(createdAt.getTime() + 86400000) : null,
    });
  }

  const open = orders.filter((o) => !["done", "cancelled"].includes(o.status));
  [1.5, 2.5, 3.5].forEach((h, idx) => {
    if (open[idx]) open[idx].slaDue = new Date(Date.now() + h * 3600000);
  });
  if (open[4]) open[4].slaDue = new Date(Date.now() - 3 * 3600000);
  if (open[5]) open[5].slaDue = new Date(Date.now() + 9 * 3600000);

  orders.sort((a, b) => a.createdAt - b.createdAt);
  const counters = {};
  const woRows = [];
  const taskRows = [];
  const partUseRows = [];
  const logRows = [];
  const eventRows = [];
  let taskId = 0;
  let partUseId = 0;
  let logId = 0;
  let eventId = 0;

  orders.forEach((o, idx) => {
    const woId = idx + 1;
    const year = o.createdAt.getUTCFullYear();
    counters[year] = (counters[year] ?? 0) + 1;
    const code = `WO-${year}-${String(counters[year]).padStart(4, "0")}`;
    woRows.push([
      woId, 1, code, o.type, o.asset.customerId, o.asset.siteId, o.asset.id, o.title[0], o.title[1],
      o.description[0], o.description[1], o.priority, o.status, o.assignee, o.createdBy,
      o.scheduledFor, o.slaDue, o.startedAt, o.completedAt, o.resolution?.[0] ?? null, o.resolution?.[1] ?? null,
      o.createdAt, o.createdAt,
    ]);

    const tasks = TASK_TEMPLATES[o.type];
    let doneCount = o.status === "done" ? tasks.length : o.status === "in_progress" ? int(1, tasks.length - 1) : 0;
    tasks.forEach((t, ti) => {
      taskId += 1;
      taskRows.push([taskId, woId, t[0], t[1], ti < doneCount, ti]);
    });

    if (o.status === "done" || (o.status === "in_progress" && rand() < 0.5)) {
      const used = new Set();
      for (let p = 0; p < int(0, 2); p++) {
        const part = pick(PARTS);
        if (used.has(part[0])) continue;
        used.add(part[0]);
        partUseId += 1;
        partUseRows.push([partUseId, woId, PARTS.indexOf(part) + 1, int(1, 2), part[6]]);
      }
    }

    if (o.startedAt) {
      const count = o.status === "done" ? int(1, 2) : 1;
      for (let l = 0; l < count; l++) {
        logId += 1;
        logRows.push([logId, woId, o.assignee ?? pick(techIds), int(45, 240), l === 0 ? "On-site diagnosis and repair" : "Follow-up visit", o.startedAt]);
      }
    }

    const events = [["created", o.createdAt, o.createdBy, "Work order created", "تم إنشاء أمر الشغل"]];
    if (o.assignee) events.push(["assigned", new Date(o.createdAt.getTime() + 1800000), dispatcherId, "Assigned to a technician", "تم الإسناد لفني"]);
    if (o.startedAt) events.push(["started", o.startedAt, o.assignee, "Technician started the job", "الفني بدأ التنفيذ"]);
    if (o.status === "on_hold") events.push(["hold", new Date(Date.now() - int(2, 20) * 3600000), o.assignee, "Waiting for a spare part from the store", "في انتظار قطعة غيار من المخزن"]);
    if (o.completedAt) events.push(["completed", o.completedAt, o.assignee, "Job completed and signed off", "تم إنجاز المهمة وتوقيعها"]);
    events.forEach((e) => {
      eventId += 1;
      eventRows.push([eventId, woId, e[2], e[0], e[3], e[4], e[1]]);
    });
  });

  await bulk(client, "work_orders", [
    "id", "tenant_id", "code", "type", "customer_id", "site_id", "asset_id", "title_en", "title_ar",
    "description_en", "description_ar", "priority", "status", "assignee_id", "created_by",
    "scheduled_for", "sla_due_at", "started_at", "completed_at", "resolution_en", "resolution_ar", "created_at", "updated_at",
  ], woRows, 100);
  await bulk(client, "wo_tasks", ["id", "work_order_id", "label_en", "label_ar", "done", "position"], taskRows, 300);
  await bulk(client, "wo_parts", ["id", "work_order_id", "part_id", "qty", "unit_price"], partUseRows, 300);
  await bulk(client, "time_logs", ["id", "work_order_id", "user_id", "minutes", "note", "logged_at"], logRows, 300);
  await bulk(client, "wo_events", ["id", "work_order_id", "actor_id", "kind", "message_en", "message_ar", "created_at"], eventRows, 300);

  for (const [table, col] of [
    ["tenants", "id"], ["users", "id"], ["customers", "id"], ["sites", "id"], ["assets", "id"],
    ["parts", "id"], ["pm_schedules", "id"], ["work_orders", "id"], ["wo_tasks", "id"],
    ["wo_parts", "id"], ["time_logs", "id"], ["wo_events", "id"], ["sla_policies", "id"],
  ]) {
    await client.query(
      `SELECT setval(pg_get_serial_sequence('${table}', '${col}'), COALESCE((SELECT max(${col}) FROM ${table}), 1))`
    );
  }

  await client.query("COMMIT");
  return { customers: customerRows.length, assets: assetRows.length, orders: woRows.length, tasks: taskRows.length };
}
