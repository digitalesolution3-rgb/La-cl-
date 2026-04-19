/* ============================================================
   PhysiQ BF — app.js  v2.0
   Terminale D · Programme officiel MENA Burkina Faso
   SaaS : Auth, Admin (PIN 761278), Mode clair/sombre, PWA
   ============================================================ */

/* ============================================================
   FIREBASE CONFIG
   Remplace ces valeurs par celles de ta console Firebase :
   https://console.firebase.google.com -> Parametres -> Config web
   ============================================================ */
const firebaseConfig = {
  apiKey: "AIzaSyDVgIZnj4Wi2cq7dbeVyxhqANL2B8k_4bM",
  authDomain: "terminale-d-e8275.firebaseapp.com",
  projectId: "terminale-d-e8275",
  storageBucket: "terminale-d-e8275.firebasestorage.app",
  messagingSenderId: "282312569044",
  appId: "1:282312569044:web:0ced0e5682bc829bb80b41"
};

/* ============================================================
   FIREBASE INIT (SDK compat via CDN - pas de npm)
   ============================================================ */
let _db = null;

async function initFirebase() {
  if (_db) return;
  /* Chargement SEQUENTIEL obligatoire :
     firebase-firestore-compat depend de firebase-app-compat.
     Promise.all (parallele) causait ReferenceError car Firestore
     se parsait avant que firebase-app soit execute. */
  await loadScript('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
  await loadScript('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore-compat.js');

  if (!firebase.apps.length) firebase.initializeApp(FB_CONFIG);
  _db = firebase.firestore();

  /* Persistance offline — echec silencieux si non supporte */
  try {
    await _db.enablePersistence({ synchronizeTabs: true });
  } catch(e) {
    if (e.code !== 'failed-precondition' && e.code !== 'unimplemented')
      console.warn('[Firebase] Persistance:', e.code);
  }
  console.log('[Firebase] Firestore OK');
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    /* Si le script est deja present dans le DOM, attendre
       qu'il soit execute (cas: rechargement rapide) */
    const existing = document.querySelector('script[src="' + src + '"]');
    if (existing) {
      /* Script deja charge et execute */
      if (typeof firebase !== 'undefined' || existing.dataset.loaded) {
        resolve(); return;
      }
      /* Script present mais pas encore execute — attendre */
      existing.addEventListener('load', resolve);
      existing.addEventListener('error', reject);
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => { s.dataset.loaded = '1'; resolve(); };
    s.onerror = () => reject(new Error('Echec chargement: ' + src));
    document.head.appendChild(s);
  });
}

/* ============================================================
   STORAGE HELPERS - abstraction Firestore
   Collection : "physiq_users"  |  doc id = numero WhatsApp
   ============================================================ */
const ST = {
  async get(wa) {
    try {
      const doc = await _db.collection('physiq_users').doc(String(wa)).get();
      return doc.exists ? doc.data() : null;
    } catch(e) { console.error('[ST.get]', e); return null; }
  },
  async set(wa, data) {
    try {
      await _db.collection('physiq_users').doc(String(wa)).set(data, { merge: true });
      return true;
    } catch(e) { console.error('[ST.set]', e); return false; }
  },
  async update(wa, fields) {
    try {
      await _db.collection('physiq_users').doc(String(wa)).update(fields);
      return true;
    } catch(e) { console.error('[ST.update]', e); return false; }
  },
  async listAll() {
    try {
      const snap = await _db.collection('physiq_users').get();
      return snap.docs.map(d => d.data());
    } catch(e) { console.error('[ST.listAll]', e); return []; }
  }
};

/* ============================================================
   PHYSICS DATA — 19 chapitres programme MENA
   ============================================================ */
const PC = [
  { t:"Cinématique — Description du mouvement", tag:"Mécanique · Ch.01", dur:"20 min",
    s:[
      { h:"Vecteurs position, vitesse et accélération", p:"La cinématique décrit les mouvements sans en étudier les causes. On utilise les vecteurs position OM⃗, vitesse v⃗ et accélération a⃗.",
        f:[{l:"Vitesse instantanée",v:"v⃗ = dOM⃗/dt  →  vx = dx/dt, vy = dy/dt",n:"Dérivée du vecteur position par rapport au temps"},{l:"Accélération",v:"a⃗ = dv⃗/dt = d²OM⃗/dt²",n:"Dérivée de la vitesse"}],
        i:"💡 MRU : a=0, v=v₀ (cste). MRUA : a=cste, v=v₀+at, x=x₀+v₀t+½at²" },
      { h:"Mouvement circulaire uniforme (MCU)", p:"Dans le MCU, ‖v‖ = constante mais la direction change. L'accélération centripète est dirigée vers le centre.",
        f:[{l:"Accélération centripète",v:"a = v²/R = Rω²",n:"Toujours dirigée vers le centre du cercle"},{l:"Période",v:"T = 2π/ω = 2πR/v   |   N = 1/T",n:"ω = pulsation en rad/s"}],
        i:"⚠️ MCU : la vitesse change de direction → accélération non nulle même si ‖v‖ = constante." }
    ], k:["v⃗=dOM⃗/dt : dérivée position","a⃗=dv⃗/dt : dérivée vitesse","MCU : a=v²/R centripète","MRU : a=0 | MRUA : a=cste"] },

  { t:"Lois du mouvement de Newton", tag:"Mécanique · Ch.02", dur:"25 min",
    s:[
      { h:"Les trois lois de Newton", p:"Les lois de Newton s'appliquent dans un référentiel galiléen. Elles constituent le fondement de la mécanique classique.",
        f:[{l:"1ère loi — Inertie",v:"ΣF⃗ext = 0⃗  ⟹  v⃗ = cste",n:"Solide isolé : MRU ou repos"},{l:"2ème loi — PFD",v:"ΣF⃗ext = m · a⃗",n:"Somme des forces = masse × accélération"},{l:"3ème loi",v:"F⃗₁/₂ = −F⃗₂/₁",n:"Forces d'interaction égales et opposées"}],
        i:"🎯 PFD : 1) Choisir le référentiel → 2) Bilan des forces → 3) Projeter sur les axes." },
      { h:"Chute libre et plan incliné", p:"Chute libre = seul le poids agit. Au BAC-D BF : utiliser g = 10 m/s² sauf indication contraire.",
        f:[{l:"Chute libre depuis le repos",v:"y(t) = ½gt²   |   vy(t) = gt",n:"Axe y vers le bas, g = 10 m/s²"},{l:"Plan incliné (angle θ, sans frottement)",v:"ax = g·sin(θ)",n:"Composante du poids selon le plan"}],
        i:"🌍 Au BAC-D BF : <strong>g = 10 m/s²</strong> par défaut." }
    ], k:["ΣF⃗=ma⃗ : PFD","Chute libre : ay=g=10 m/s²","3ème loi : F⃗₁/₂=−F⃗₂/₁","Référentiel terrestre ≈ galiléen"] },

  { t:"Travail et Énergie cinétique", tag:"Mécanique · Ch.03", dur:"20 min",
    s:[
      { h:"Travail d'une force", p:"Le travail mécanique mesure l'effet d'une force sur un déplacement. W>0 : moteur. W<0 : résistant. W=0 : force perpendiculaire.",
        f:[{l:"Travail d'une force constante",v:"W = F · d · cos(α)",n:"α = angle entre F⃗ et le déplacement. Unité : Joule (J)"},{l:"Travail du poids",v:"W(P⃗) = mg·(zA − zB)",n:"Positif si descente, négatif si montée"}],
        i:"💡 La réaction normale ne travaille pas (⊥ au déplacement)." },
      { h:"Théorème de l'énergie cinétique", p:"L'énergie cinétique Ec=½mv². Le théorème TEC relie la variation d'Ec à la somme des travaux.",
        f:[{l:"Énergie cinétique",v:"Ec = ½mv²",n:"Toujours ≥ 0. Unité : Joule"},{l:"Théorème TEC",v:"ΔEc = Ec_B − Ec_A = ΣW(F⃗)",n:"Variation Ec = somme des travaux"}],
        i:"⚡ Le TEC permet de trouver la vitesse directement, sans les équations du mouvement !" }
    ], k:["W=F·d·cosα","Ec=½mv²","ΔEc=ΣW (TEC)","W(P)=mg(zA−zB)"] },

  { t:"Mouvement dans un champ de gravitation", tag:"Mécanique · Ch.04", dur:"22 min",
    s:[
      { h:"Loi de gravitation universelle", p:"Deux corps s'attirent avec une force proportionnelle au produit de leurs masses et inversement proportionnelle au carré de leur distance.",
        f:[{l:"Force gravitationnelle",v:"F = G·m₁·m₂ / d²",n:"G = 6,67×10⁻¹¹ N·m²·kg⁻²"},{l:"Champ gravitationnel",v:"g = G·M / r²",n:"Champ créé par M à distance r"}],
        i:"🌍 Surface Terre : g ≈ 9,8 m/s². En altitude h : g(h) = GM/(R+h)²." },
      { h:"Satellites — 3ème loi de Kepler", p:"Satellite en orbite circulaire : la gravitation fournit l'accélération centripète.",
        f:[{l:"Vitesse orbitale",v:"v = √(GM/r)",n:"r = distance centre Terre-satellite"},{l:"3ème loi de Kepler",v:"T² / r³ = 4π² / (GM) = cste",n:"Valable pour tous les satellites de la Terre"}],
        i:"🛰️ Satellite géostationnaire : T = 24h, r ≈ 42 000 km. Reste fixe par rapport à la Terre." }
    ], k:["F=Gm₁m₂/d²","g=GM/r²","v satellite=√(GM/r)","T²/r³=4π²/(GM)"] },

  { t:"Particule chargée dans un champ électrique E", tag:"Mécanique · Ch.05", dur:"20 min",
    s:[
      { h:"Force électrique et mouvement", p:"Charge q dans E⃗ uniforme : force F⃗=qE⃗. Si seule force active → a⃗=(q/m)E⃗ = constante.",
        f:[{l:"Force électrique",v:"F⃗ = q · E⃗",n:"q en Coulombs, E en V/m, F en N"},{l:"Champ entre plaques parallèles",v:"E = U / d",n:"U = tension, d = écartement des plaques"}],
        i:"⚡ Entre plaques : MRU selon x (vitesse v₀), MRUA selon y. Trajectoire <strong>parabolique</strong>." },
      { h:"Déflexion électrique", p:"Particule pénétrant horizontalement entre deux plaques : trajectoire parabolique. Principe des oscilloscopes.",
        f:[{l:"Équations du mouvement",v:"x = v₀t  |  y = ½·(qE/m)·t²",n:"Analogue à la chute libre"},{l:"Déviation à la sortie",v:"y = qEL² / (2mv₀²)",n:"L = longueur des plaques"}],
        i:"💡 Utilisé dans les oscilloscopes cathodiques et les tubes TV (anciens modèles)." }
    ], k:["F⃗=qE⃗","a⃗=(q/m)E⃗ si E seul","E=U/d entre plaques","Trajectoire parabolique"] },

  { t:"Particule chargée dans un champ magnétique B", tag:"Mécanique · Ch.06", dur:"20 min",
    s:[
      { h:"Force de Lorentz", p:"Charge q en mouvement v⃗ dans B⃗ : force de Lorentz F⃗=qv⃗×B⃗. Toujours perpendiculaire à v⃗ → ne travaille pas.",
        f:[{l:"Force de Lorentz",v:"F⃗ = q·v⃗×B⃗   |   |F| = qvB·sinθ",n:"θ = angle entre v⃗ et B⃗. Perpendiculaire à v⃗ et B⃗"}],
        i:"🔄 F⊥v⃗ → W=0. La force de Lorentz ne modifie pas la vitesse (norme), seulement la direction." },
      { h:"Trajectoire circulaire dans B⃗", p:"Si v⃗⊥B⃗ : force de Lorentz = force centripète → la particule décrit un cercle.",
        f:[{l:"Rayon de la trajectoire",v:"r = mv / (qB)",n:"m = masse, v = vitesse, q = charge, B = champ"},{l:"Période (principe du cyclotron)",v:"T = 2πm / (qB)",n:"Indépendante de la vitesse !"}],
        i:"🏥 Cyclotron : T indépendant de v. Utilisé en médecine nucléaire pour produire des radioéléments (PET scan)." }
    ], k:["F⃗=qv⃗×B⃗ : force de Lorentz","W(Lorentz)=0","r=mv/(qB)","T=2πm/(qB) indépendant de v"] },

  { t:"Oscillations mécaniques", tag:"Mécanique · Ch.07", dur:"22 min",
    s:[
      { h:"Pendule simple et masse-ressort", p:"Un oscillateur mécanique oscille autour de sa position d'équilibre. Deux cas fondamentaux : pendule simple et système masse-ressort.",
        f:[{l:"Période du pendule simple",v:"T₀ = 2π · √(L/g)",n:"L = longueur, g = 10 m/s². Valable pour petits angles."},{l:"Période du ressort",v:"T₀ = 2π · √(m/k)",n:"m = masse (kg), k = raideur (N/m)"}],
        i:"📐 Pendule : T₀ indépendant de la masse ! Ressort : T₀ indépendant de g !" },
      { h:"Équation horaire et énergie mécanique", p:"Oscillations libres (sans frottement) : amplitude constante. Avec frottement : oscillations amorties.",
        f:[{l:"Équation horaire (oscillations libres)",v:"x(t) = Xm · cos(ω₀t + φ)",n:"Xm = amplitude, ω₀ = 2π/T₀ = pulsation propre"},{l:"Énergie mécanique (ressort)",v:"Em = ½mv² + ½kx² = cste",n:"Conservée en l'absence de frottement"}],
        i:"🔋 À x=0 : Ec=max, Ep=0. À x=±Xm : Ec=0, Ep=max. L'énergie oscille entre cinétique et potentielle." }
    ], k:["T₀=2π√(L/g) : pendule","T₀=2π√(m/k) : ressort","x(t)=Xm·cos(ω₀t+φ)","Em=½mv²+½kx²=cste"] },

  { t:"Le condensateur", tag:"Électricité · Ch.08", dur:"22 min",
    s:[
      { h:"Charge et décharge", p:"Condensateur de capacité C (Farads) : Q=CU. En régime variable : i=C·du/dt. La charge se fait via une résistance R avec τ=RC.",
        f:[{l:"Relation fondamentale",v:"Q = C·U   |   i = C·(du/dt)",n:"C en Farads, Q en Coulombs, U en Volts"},{l:"Charge (tension initiale U₀=0)",v:"u(t) = E·(1 − e^(−t/RC))",n:"τ = RC = constante de temps"}],
        i:"⏱️ Au bout de 5τ : condensateur ≈ chargé (99,3%). À t=τ : u ≈ 0,63·E." },
      { h:"Énergie et décharge", p:"L'énergie emmagasinée : Ec=½CU². La décharge suit une loi exponentielle décroissante.",
        f:[{l:"Énergie stockée",v:"Ec = ½CU² = Q²/(2C)",n:"Énergie en Joules"},{l:"Décharge (tension initiale U₀)",v:"u(t) = U₀ · e^(−t/RC)",n:"À t=τ : u = U₀/e ≈ 0,37·U₀"}],
        i:"💡 À t=τ : lire u sur le graphe à 0,37·U₀ (décharge) ou 0,63·E (charge). τ=RC en secondes." }
    ], k:["i=C·du/dt","Charge : u=E(1−e^(−t/RC))","Décharge : u=U₀·e^(−t/RC)","Ec=½CU²","τ=RC"] },

  { t:"La bobine inductive", tag:"Électricité · Ch.09", dur:"20 min",
    s:[
      { h:"Propriétés de la bobine", p:"Bobine d'inductance L (Henrys) : s'oppose aux variations de courant. Tension : u_L=L·di/dt.",
        f:[{l:"Tension aux bornes de la bobine",v:"u_L = L · (di/dt)",n:"L en Henrys, i en Ampères, u en Volts"},{l:"Énergie magnétique",v:"Em = ½L · i²",n:"Stockée dans le champ magnétique de la bobine"}],
        i:"⚠️ Bobine idéale : le courant ne peut pas varier instantanément. Bobine réelle : résistance interne r." },
      { h:"Circuit RL — Établissement du courant", p:"Dans un circuit RL série, le courant croît ou décroît exponentiellement. Constante de temps τ_L=L/R.",
        f:[{l:"Établissement (courant initial = 0)",v:"i(t) = Imax·(1 − e^(−t/τ_L))   avec τ_L = L/R",n:"Imax = E/R"},{l:"Disparition du courant",v:"i(t) = I₀ · e^(−t/τ_L)",n:"Décroissance exponentielle"}],
        i:"🔄 Analogie : bobine/courant ↔ condensateur/tension. τ_L = L/R (en secondes si L en H, R en Ω)." }
    ], k:["u_L=L·di/dt","Em=½Li²","τ_L=L/R","Le courant ne varie pas instantanément"] },

  { t:"Oscillations électriques forcées", tag:"Électricité · Ch.10", dur:"22 min",
    s:[
      { h:"Circuit LC — Oscillations libres", p:"Un circuit LC produit des oscillations électriques. L'énergie oscille entre le condensateur (électrique) et la bobine (magnétique).",
        f:[{l:"Pulsation propre",v:"ω₀ = 1/√(LC)   |   f₀ = 1/(2π√LC)",n:"T₀ = 2π√(LC)"},{l:"Énergie totale (LC idéal)",v:"E_tot = ½Li² + ½CU² = cste",n:"Conservée sans résistance"}],
        i:"🔄 Analogie mécanique : C↔1/k, L↔m, q↔x, i↔v." },
      { h:"Résonance en circuit RLC", p:"À la fréquence propre f₀ : résonance → amplitude maximale. La résistance R amortit les oscillations.",
        f:[{l:"Fréquence de résonance",v:"f_r = f₀ = 1/(2π√LC)",n:"Impédance minimale = R à la résonance"},{l:"Facteur de qualité",v:"Q = (1/R) · √(L/C)",n:"Grand Q → résonance très sélective"}],
        i:"📻 Résonance utilisée dans les circuits de sélection (radio, TV). On choisit la station en faisant varier C." }
    ], k:["ω₀=1/√(LC)","f₀=1/(2π√LC)","Résonance à f=f₀","R amortit","Q=(1/R)√(L/C)"] },

  { t:"Le noyau atomique", tag:"Nucléaire · Ch.11", dur:"18 min",
    s:[
      { h:"Constitution et notation", p:"Noyau : Z protons + N neutrons. Notation : ᴬ𝓩X avec A=Z+N. Isotopes : même Z, A différents.",
        f:[{l:"Notation du noyau",v:"ᴬ𝓩X  avec  A = Z + N",n:"Z = protons, N = neutrons, A = nombre de masse"},{l:"Défaut de masse",v:"Δm = Z·mp + N·mn − m_noyau",n:"mp = 1,6726×10⁻²⁷ kg | mn = 1,6749×10⁻²⁷ kg"}],
        i:"⚛️ Isotopes : même Z (même élément chimique), A différents. Ex : ¹H, ²H (deutérium), ³H (tritium)." },
      { h:"Énergie de liaison — Relation d'Einstein", p:"Le défaut de masse correspond à l'énergie de liaison : El = Δm·c². C'est l'énergie qui lie les nucléons.",
        f:[{l:"Énergie de liaison",v:"El = Δm · c²   (c = 3×10⁸ m/s)",n:"1 u.m.a = 1,66×10⁻²⁷ kg = 931,5 MeV"},{l:"Énergie de liaison par nucléon",v:"El / A",n:"Maximum ≈ 8,8 MeV/nucléon pour le Fer-56"}],
        i:"💥 Fer-56 : noyau le plus stable. E=mc² : une masse correspond à de l'énergie (Einstein, 1905)." }
    ], k:["A=Z+N","Isotopes : même Z","Δm=Zmp+Nmn−m_noyau","El=Δm·c²","Fer-56 : plus stable"] },

  { t:"La radioactivité", tag:"Nucléaire · Ch.12", dur:"25 min",
    s:[
      { h:"Types de désintégrations radioactives", p:"Noyau instable → se désintègre spontanément. Lois de Soddy : conservation de A et Z dans toute désintégration.",
        f:[{l:"Désintégration α",v:"ᴬ𝓩X → ᴬ⁻⁴₍𝓩₋₂₎Y + ⁴₂He",n:"A perd 4, Z perd 2"},{l:"Désintégration β⁻",v:"ᴬ𝓩X → ᴬ₍𝓩₊₁₎Y + ⁰₋₁e + ν̄ₑ",n:"Neutron → proton + électron"},{l:"Désintégration β⁺",v:"ᴬ𝓩X → ᴬ₍𝓩₋₁₎Y + ⁰₊₁e + νₑ",n:"Proton → neutron + positron"}],
        i:"☢️ Rayonnement γ : photon haute énergie accompagnant α ou β. Ne modifie pas A ni Z." },
      { h:"Loi de décroissance radioactive", p:"Le nombre de noyaux radioactifs diminue exponentiellement. La demi-vie t½ est le temps pour que la moitié se désintègre.",
        f:[{l:"Loi de décroissance",v:"N(t) = N₀ · e^(−λt)   |   A(t) = λ·N(t)",n:"λ = constante radioactive (s⁻¹)"},{l:"Demi-vie",v:"t½ = ln(2)/λ ≈ 0,693/λ",n:"Après n demi-vies : N = N₀/2ⁿ"}],
        i:"⏳ Après 1 t½ : 50%. Après 2 : 25%. Après 3 : 12,5%. Après n : N₀/2ⁿ. Retenir absolument !" }
    ], k:["Soddy : conservation A et Z","α : A−4, Z−2","β⁻ : neutron→proton (Z+1)","N(t)=N₀e^(−λt)","t½=ln2/λ","N=N₀/2ⁿ après n t½"] },

  { t:"Réactions nucléaires provoquées", tag:"Nucléaire · Ch.13", dur:"20 min",
    s:[
      { h:"Fission et fusion nucléaire", p:"Fission : noyau lourd + neutron → fragments légers + neutrons + énergie. Fusion : noyaux légers → noyau lourd + énergie.",
        f:[{l:"Énergie libérée (Q)",v:"Q = Δm · c²  avec  Δm = m_réactifs − m_produits",n:"Q > 0 : réaction exoénergétique (libère énergie)"},{l:"Exemple fission (235U)",v:"²³⁵₉₂U + n → ¹⁴¹₅₆Ba + ⁹²₃₆Kr + 3n",n:"Vérifier : A : 236=141+92+3 ✓ | Z : 92=56+36 ✓"}],
        i:"⚡ Fission : centrales nucléaires. Fusion : énergie du Soleil. Les deux libèrent Q=Δm·c²." },
      { h:"Lois de conservation (règles de Soddy)", p:"Toute réaction nucléaire conserve le nombre de masse A, le numéro atomique Z, l'énergie totale et la quantité de mouvement.",
        f:[{l:"Conservation obligatoire",v:"ΣA_réactifs = ΣA_produits\nΣZ_réactifs = ΣZ_produits",n:"Règles de Soddy : toujours vérifier !"}],
        i:"🔬 Méthode : poser ᴬ𝓩X inconnu, utiliser ΣA et ΣZ pour trouver A et Z, identifier l'élément." }
    ], k:["Fission : noyau lourd→fragments","Fusion : noyaux légers→lourd","Q=Δm·c²","Conservation A et Z (Soddy)","Q>0 : exoénergétique"] },

  { t:"Solutions aqueuses et pH", tag:"Chimie Gén. · Ch.14", dur:"20 min",
    s:[
      { h:"Produit ionique de l'eau et pH", p:"L'eau se dissocie : Ke=[H₃O⁺][OH⁻]=10⁻¹⁴ à 25°C. Le pH mesure l'acidité de la solution.",
        f:[{l:"Produit ionique",v:"Ke = [H₃O⁺]·[OH⁻] = 10⁻¹⁴  (à 25°C)",n:"pKe = 14. Concentrations en mol/L"},{l:"Définition du pH",v:"pH = −log[H₃O⁺]   |   [H₃O⁺] = 10^(−pH)",n:"pH < 7 : acide | pH = 7 : neutre | pH > 7 : basique"}],
        i:"🧪 Acide fort : [H₃O⁺]=Ca → <strong>pH=−log(Ca)</strong>. Base forte : pH=14+log(Cb)." },
      { h:"Acides et bases forts", p:"Acide fort : totalement dissocié (HCl, HNO₃, H₂SO₄). Base forte : totalement dissociée (NaOH, KOH).",
        f:[{l:"Acide fort (concentration Ca)",v:"pH = −log(Ca)",n:"HCl → H⁺ + Cl⁻ : dissociation totale"},{l:"Base forte (concentration Cb)",v:"pH = 14 + log(Cb)",n:"NaOH → Na⁺ + OH⁻ : dissociation totale"}],
        i:"⚗️ Formules directement applicables au BAC-D ! Toujours vérifier que Ca (ou Cb) est en mol/L." }
    ], k:["Ke=[H₃O⁺][OH⁻]=10⁻¹⁴","pH=−log[H₃O⁺]","Acide fort : pH=−log(Ca)","Base forte : pH=14+log(Cb)","pH<7 acide | >7 basique"] },

  { t:"Couples Acide/Base — Ka et pKa", tag:"Chimie Gén. · Ch.15", dur:"22 min",
    s:[
      { h:"Acides faibles et constante Ka", p:"Acide faible AH : partiellement dissocié. Ka = constante d'acidité. pKa = −log(Ka). Plus pKa est petit → acide plus fort.",
        f:[{l:"Constante d'acidité",v:"AH + H₂O ⇌ A⁻ + H₃O⁺\nKa = [A⁻][H₃O⁺]/[AH]",n:"pKa = −log(Ka)"},{l:"Relation pKa − pKb",v:"pKa + pKb = pKe = 14  (à 25°C)",n:"Pour un couple acide/base conjugué"}],
        i:"📊 pH < pKa : AH prédomine. pH > pKa : A⁻ prédomine. À pH = pKa : [AH] = [A⁻]." },
      { h:"pH des solutions d'acides/bases faibles", p:"Pour un acide faible de concentration Ca et de pKa donné, formule approchée.",
        f:[{l:"pH acide faible",v:"pH ≈ ½(pKa − log Ca)",n:"Valable si Ka·Ca << 1 (taux ionisation faible)"},{l:"pH base faible",v:"pH ≈ 7 + ½(pKa + log Cb)",n:"Ou : pH ≈ 14 − ½(pKb − log Cb)"}],
        i:"🎯 Au BAC : au point demi-équivalence d'un dosage, <strong>pH = pKa</strong> !" }
    ], k:["Ka=[A⁻][H₃O⁺]/[AH]","pKa+pKb=14","pH<pKa : AH prédomine","pH≈½(pKa−logCa) acide faible","pH=pKa au demi-équivalent"] },

  { t:"Réactions acide-base — Dosages", tag:"Chimie Gén. · Ch.16", dur:"20 min",
    s:[
      { h:"Neutralisation et équivalence", p:"Réaction HCl + NaOH : totale (K=10¹⁴). À l'équivalence : n(H₃O⁺) = n(OH⁻). Pour HCl/NaOH : pH=7.",
        f:[{l:"Réaction de neutralisation",v:"H₃O⁺ + OH⁻ → 2H₂O  (réaction totale)",n:"pH = 7 à l'équivalence (acide fort + base forte)"},{l:"Relation à l'équivalence",v:"Ca·Va = Cb·Vb  (rapport 1:1)",n:"Permet de calculer la concentration inconnue"}],
        i:"🔬 L'indicateur doit virer dans la zone du saut de pH autour de l'équivalence." },
      { h:"Acide faible / base forte — Tampon", p:"Dosage acide faible/base forte : pH d'équivalence > 7. Solution tampon : mélange AH/A⁻ résiste aux variations de pH.",
        f:[{l:"pH équivalence (acide faible / base forte)",v:"pH_eq = 7 + ½(pKa + log Ca)",n:"pH > 7 car A⁻ (base conjuguée) est basique"},{l:"Henderson-Hasselbalch (tampon)",v:"pH = pKa + log([A⁻]/[AH])",n:"Formule fondamentale de la solution tampon"}],
        i:"💊 Le sang (pH ≈ 7,4) est un tampon bicarbonate/CO₂. Vital en biologie." }
    ], k:["Ca·Va=Cb·Vb à l'équivalence","HCl+NaOH : pH=7","AF/BF : pH>7 équivalence","pH=pKa+log([A⁻]/[AH])","Tampon : résiste aux variations"] },

  { t:"Les alcools", tag:"Chimie Org. · Ch.17", dur:"20 min",
    s:[
      { h:"Classification des alcools", p:"Alcool : groupe −OH sur carbone saturé. Primaire : −CH₂OH. Secondaire : >CHOH. Tertiaire : >C(OH)−. La classe détermine les produits d'oxydation.",
        f:[{l:"Formule générale",v:"R−OH  (alcool)\nCnH2n+2O (chaîne linéaire saturée)",n:"Méthanol : CH₃OH | Éthanol : C₂H₅OH (primaire)"},{l:"Identification par oxydation",v:"Primaire → Aldéhyde → Acide\nSecondaire → Cétone\nTertiaire → Non oxydable",n:"Oxydation ménagée (K₂Cr₂O₇/H⁺)"}],
        i:"🧪 Tests : aldéhyde réduit Fehling (Cu₂O↓ rouge) et Tollens (Ag↓ miroir). Cétone ne réagit pas." },
      { h:"Oxydation ménagée des alcools", p:"Oxydants doux : KMnO₄ dilué, K₂Cr₂O₇/H⁺. Les produits dépendent de la classe de l'alcool.",
        f:[{l:"Alcool primaire (oxydation partielle)",v:"R−CH₂OH → R−CHO (aldéhyde)",n:"Puis R−CHO → R−COOH si excès d'oxydant"},{l:"Alcool secondaire",v:"R−CHOH−R′ → R−CO−R′ (cétone)",n:"S'arrête à la cétone (cétone = non oxydable en ménagé)"}],
        i:"🔬 Tests de l'aldéhyde : Fehling (précipité rouge Cu₂O) et Tollens (miroir d'argent). Cétone = négatif." }
    ], k:["−OH : groupe alcool","Primaire → aldéhyde (oxydation ménagée)","Secondaire → cétone","Tertiaire → non oxydable","Aldéhyde : Fehling✓ Tollens✓"] },

  { t:"Aldéhydes et Cétones", tag:"Chimie Org. · Ch.18", dur:"18 min",
    s:[
      { h:"Groupes fonctionnels et propriétés", p:"Aldéhyde : −CHO en bout de chaîne. Cétone : C=O entre deux carbones (en milieu de chaîne). L'aldéhyde est réducteur, la cétone ne l'est pas.",
        f:[{l:"Groupe aldéhyde",v:"R−CHO  (ex : éthanal CH₃CHO)",n:"Carbone carbonyle en bout de chaîne"},{l:"Groupe cétone",v:"R−CO−R′  (ex : propanone CH₃COCH₃)",n:"Carbone carbonyle en milieu de chaîne"}],
        i:"⚗️ Clé : aldéhyde = <strong>réducteur</strong>. Cétone = non réducteur dans les conditions douces." },
      { h:"Tests de reconnaissance", p:"Distinguer aldéhyde et cétone par des réactions d'oxydation spécifiques.",
        f:[{l:"Test de Tollens (miroir d'argent)",v:"RCHO + Ag(NH₃)₂⁺ → RCO₂⁻ + Ag↓",n:"Dépôt brillant argent = aldéhyde ✓"},{l:"Test de Fehling",v:"RCHO + 2Cu²⁺ → RCOO⁻ + Cu₂O↓ (rouge brique)",n:"Précipité rouge brique = aldéhyde ✓"}],
        i:"🔬 Cétone : ne réagit ni avec Tollens ni avec Fehling. Tests très fréquents au BAC-D !" }
    ], k:["Aldéhyde : R−CHO (bout de chaîne)","Cétone : R−CO−R′ (milieu)","Aldéhyde : Tollens✓ Fehling✓","Cétone : Tollens✗ Fehling✗"] },

  { t:"Acides carboxyliques — Estérification & Saponification", tag:"Chimie Org. · Ch.19", dur:"25 min",
    s:[
      { h:"Estérification", p:"Acide carboxylique (−COOH) + alcool → ester + eau. Réaction lente, limitée (K≈4), athermique.",
        f:[{l:"Réaction d'estérification",v:"R−COOH + R′−OH ⇌ R−COO−R′ + H₂O",n:"Catalyseur H⁺. Équilibre. Taux ≈ 2/3 (67%) avec réactifs purs."},{l:"Constante d'équilibre",v:"K = [ester]·[eau] / ([acide]·[alcool]) ≈ 4",n:"Pour acide et alcool simples"}],
        i:"⚖️ Pour déplacer l'équilibre vers l'ester : excès d'un réactif, éliminer l'eau ou l'ester, agent déshydratant." },
      { h:"Hydrolyse et Saponification", p:"Hydrolyse acide : réaction inverse, lente et limitée. Saponification : hydrolyse par base forte → totale et irréversible.",
        f:[{l:"Hydrolyse acide",v:"R−COO−R′ + H₂O ⇌ R−COOH + R′−OH",n:"Lente et limitée (inverse de l'estérification)"},{l:"Saponification",v:"R−COO−R′ + NaOH → R−COONa + R′−OH",n:"Totale et irréversible. Produit : carboxylate de sodium = savon"}],
        i:"🧼 Saponification des corps gras → glycérol + carboxylates de sodium = <strong>savons</strong> !" }
    ], k:["RCOOH+R′OH⇌RCOOR′+H₂O","K≈4, lente, limitée, athermique","Saponification : base forte, totale","Savon = carboxylate de sodium (R−COONa)"] }
];

/* ============================================================
   MATHS DATA — 8 chapitres programme MENA Terminale D BF
   ============================================================ */
const MC = [
  { t:"Fonctions — Limites et Continuité", tag:"Maths · Ch.M1", dur:"25 min",
    s:[
      { h:"Limites de fonctions", p:"La limite en un point ou en ±∞ décrit le comportement de f au voisinage. Outils : factorisation, conjugué, levée des formes indéterminées.",
        f:[{l:"Limites classiques fondamentales",v:"lim(sin x / x) = 1  quand x→0\nlim((1+1/n)ⁿ) = e  quand n→∞",n:"À mémoriser absolument"},{l:"Limite d'une composée",v:"Si lim f(x)=L et g continue en L\nalors lim g(f(x)) = g(L)",n:"Composition des limites"}],
        i:"💡 Formes indéterminées : ∞/∞, 0/0, ∞−∞, 0×∞. Toujours lever l'indétermination avant de conclure." },
      { h:"Continuité et TVI", p:"f est continue en a si lim f(x) quand x→a = f(a). Le Théorème des Valeurs Intermédiaires est fondamental.",
        f:[{l:"Théorème des valeurs intermédiaires (TVI)",v:"f continue sur [a,b], k entre f(a) et f(b)\n⟹ ∃ c ∈ ]a,b[ tel que f(c) = k",n:"Si f(a)·f(b) < 0 → l'équation f(x)=0 a une solution"},{l:"Continuité en a",v:"lim f(x) quand x→a = f(a)",n:"Limite à gauche = valeur = limite à droite"}],
        i:"🎯 TVI très utilisé au BAC pour prouver qu'une équation admet une solution dans un intervalle." }
    ], k:["lim(sinx/x)=1 en 0","Formes indéterminées : lever avant conclure","TVI : f(a)·f(b)<0 → solution","Continuité en a : lim=f(a)"] },

  { t:"Dérivées — Calcul et Applications", tag:"Maths · Ch.M2", dur:"25 min",
    s:[
      { h:"Formules de dérivation", p:"La dérivée f′(x) = taux de variation instantané = pente de la tangente à la courbe en x.",
        f:[{l:"Dérivées usuelles",v:"(xⁿ)′ = nxⁿ⁻¹ | (eˣ)′ = eˣ | (lnx)′ = 1/x\n(sinx)′ = cosx | (cosx)′ = −sinx",n:"À mémoriser absolument"},{l:"Règles de calcul",v:"(uv)′ = u′v + uv′\n(u/v)′ = (u′v − uv′) / v²\n(f∘u)′ = u′ · f′(u)  (dérivée composée)",n:"Formules fondamentales"}],
        i:"📐 f′(a) > 0 : f croissante en a. f′(a) < 0 : f décroissante en a." },
      { h:"Applications : variations et extrema", p:"Tableau de signe de f′ → tableau de variations de f. f′(a)=0 → éventuel extremum.",
        f:[{l:"Extremum en a",v:"f′(a) = 0 et f′ change de signe → extremum\nf′′(a) > 0 : minimum | f′′(a) < 0 : maximum",n:"Condition suffisante de second ordre"},{l:"Équation de la tangente en a",v:"y = f(a) + f′(a) · (x − a)",n:"Pente = f′(a)"}],
        i:"🔍 Méthode BAC : 1) f′ → 2) Tableau de signe → 3) Tableau de variations → 4) Extrema." }
    ], k:["(xⁿ)′=nxⁿ⁻¹","(eˣ)′=eˣ | (lnx)′=1/x","(uv)′=u′v+uv′","f′>0 croissante | f′<0 décroissante","Tangente : y=f(a)+f′(a)(x−a)"] },

  { t:"Intégration", tag:"Maths · Ch.M3", dur:"25 min",
    s:[
      { h:"Primitives et intégrale définie", p:"Une primitive F de f vérifie F′=f. L'intégrale définie : ∫[a,b] f(x)dx = F(b)−F(a) (formule de Newton-Leibniz).",
        f:[{l:"Primitives usuelles",v:"∫xⁿdx = xⁿ⁺¹/(n+1)+C | ∫eˣdx = eˣ+C\n∫(1/x)dx = ln|x|+C | ∫sinxdx = −cosx+C\n∫cosxdx = sinx+C",n:"Table des primitives fondamentales"},{l:"Intégrale définie",v:"∫[a,b] f(x)dx = [F(x)]ᵃᵇ = F(b) − F(a)",n:"Formule de Newton-Leibniz"}],
        i:"💡 L'intégration est l'inverse de la dérivation. Ajouter la constante C pour les primitives indéfinies." },
      { h:"Applications géométriques — IPP", p:"L'intégrale définie calcule l'aire entre la courbe et l'axe des abscisses. L'IPP permet de calculer certaines intégrales complexes.",
        f:[{l:"Aire entre courbe et axe",v:"A = ∫[a,b] |f(x)| dx",n:"Prendre la valeur absolue si f change de signe"},{l:"Intégration par parties (IPP)",v:"∫u·v′ dx = [u·v] − ∫u′·v dx",n:"Utile pour ∫xeˣ, ∫xlnx, ∫xcosx..."}],
        i:"📊 Méthode IPP : choisir u et v′ judicieusement. Ex : ∫xeˣdx → u=x, v′=eˣ." }
    ], k:["F′=f : F est primitive de f","∫[a,b]f=F(b)−F(a)","∫xⁿdx=xⁿ⁺¹/(n+1)","∫eˣdx=eˣ","A=∫|f(x)|dx","IPP : ∫uv′=[uv]−∫u′v"] },

  { t:"Équations différentielles", tag:"Maths · Ch.M4", dur:"22 min",
    s:[
      { h:"Équation du 1er ordre : y′ + ay = b", p:"Une équation différentielle (ED) est une relation entre une fonction inconnue y et ses dérivées. Programme MENA : y′+ay=b.",
        f:[{l:"Équation homogène y′+ay=0",v:"y = C · e^(−ax)",n:"C = constante déterminée par la condition initiale"},{l:"Équation complète y′+ay=b",v:"y = C·e^(−ax) + b/a  (si a ≠ 0)",n:"= solution homogène + particulière (yₚ = b/a)"}],
        i:"💡 Condition initiale y(0)=y₀ → remplacer x=0 dans y = Ce^(−ax)+b/a pour trouver C." },
      { h:"Applications physiques", p:"Les ED du 1er ordre modélisent : charge du condensateur RC, circuit RL, décroissance radioactive, refroidissement de Newton.",
        f:[{l:"Charge condensateur RC",v:"RC·u′ + u = E  →  u(t) = E + (u₀−E)e^(−t/RC)",n:"u₀ = tension initiale | τ = RC"},{l:"Refroidissement de Newton",v:"τ·T′ + T = T_ext  →  T(t) = T_ext+(T₀−T_ext)e^(−t/τ)",n:"τ = constante de temps thermique"}],
        i:"⚡ La même équation y′+ay=b apparaît en physique (RC, RL) et en thermique (refroidissement) !" }
    ], k:["y′+ay=0 → y=Ce^(−ax)","y′+ay=b → y=Ce^(−ax)+b/a","Condition initiale → trouver C","Applications : RC, RL, radioactivité, refroidissement"] },

  { t:"Suites numériques", tag:"Maths · Ch.M5", dur:"22 min",
    s:[
      { h:"Suites arithmétiques et géométriques", p:"Suite arithmétique : raison r cste (uₙ₊₁=uₙ+r). Suite géométrique : raison q cste (uₙ₊₁=q·uₙ).",
        f:[{l:"Suite arithmétique",v:"uₙ = u₀ + n·r\nSₙ = (n+1)·(u₀+uₙ)/2",n:"r = uₙ₊₁ − uₙ = raison"},{l:"Suite géométrique",v:"uₙ = u₀ · qⁿ\nSₙ = u₀·(1−qⁿ⁺¹)/(1−q)  si q ≠ 1",n:"q = uₙ₊₁/uₙ = raison"}],
        i:"📐 Formule somme géométrique : Sₙ = u₀×(1−qⁿ⁺¹)/(1−q). À connaître impérativement !" },
      { h:"Suites définies par récurrence et convergence", p:"Suite monotone et bornée → convergente. Trouver la limite l en posant l = f(l).",
        f:[{l:"Suite uₙ₊₁ = f(uₙ)",v:"Si lim uₙ = l existe alors l = f(l)",n:"L'équation l=f(l) donne les limites possibles"},{l:"Théorème des gendarmes",v:"uₙ ≤ vₙ ≤ wₙ et lim uₙ = lim wₙ = L\n⟹ lim vₙ = L",n:"Également appelé théorème de l'étreinte"}],
        i:"🎯 Démontrer la monotonie : uₙ₊₁−uₙ (arithmétique) ou uₙ₊₁/uₙ (géométrique ou récurrente)." }
    ], k:["Arith: uₙ=u₀+nr | Sₙ=(n+1)(u₀+uₙ)/2","Géo: uₙ=u₀qⁿ | Sₙ=u₀(1−qⁿ⁺¹)/(1−q)","Limite l : résoudre l=f(l)","Monotone bornée → convergente","Gendarmes"] },

  { t:"Nombres complexes", tag:"Maths · Ch.M6", dur:"24 min",
    s:[
      { h:"Forme algébrique et module", p:"Nombre complexe z=a+ib avec i²=−1. a=Re(z) : partie réelle. b=Im(z) : partie imaginaire.",
        f:[{l:"Module et conjugué",v:"|z| = √(a²+b²)   |   z̄ = a − ib",n:"|z|² = z·z̄ = a²+b²"},{l:"Forme trigonométrique et exponentielle",v:"z = r·(cosθ + i·sinθ) = r·e^(iθ)\nr = |z|,  θ = arg(z)",n:"Formule d'Euler : e^(iπ)+1 = 0"}],
        i:"💡 |z₁·z₂| = |z₁|·|z₂| et arg(z₁z₂) = arg(z₁)+arg(z₂). Multiplication = rotation + homothétie." },
      { h:"Racines et applications", p:"Tout polynôme de degré n admet n racines complexes. Méthode pour les racines carrées d'un complexe.",
        f:[{l:"Racines carrées de z=a+ib",v:"Poser z=(x+iy)² → x²−y²=a\net 2xy=b et x²+y²=|z|",n:"Résoudre le système à 3 équations"},{l:"Équation z²+pz+q=0",v:"Δ = p²−4q\nSi Δ < 0 : racines complexes conjuguées\nz = (−p ± √Δ) / 2",n:"Discriminant complexe si Δ < 0"}],
        i:"📐 Plan complexe : z = re^(iθ) représente le point (r·cosθ, r·sinθ). Rotation d'angle θ." }
    ], k:["z=a+ib, i²=−1","|z|=√(a²+b²)","Forme expo : z=re^(iθ)","|z₁z₂|=|z₁||z₂|","arg(z₁z₂)=arg(z₁)+arg(z₂)","Δ<0 → racines complexes"] },

  { t:"Probabilités et Statistiques", tag:"Maths · Ch.M7", dur:"22 min",
    s:[
      { h:"Probabilités conditionnelles et indépendance", p:"P(A|B) = probabilité de A sachant B réalisé. Formule des probabilités totales. Indépendance si P(A∩B)=P(A)·P(B).",
        f:[{l:"Probabilité conditionnelle",v:"P(A|B) = P(A∩B) / P(B)  si P(B) > 0",n:"P(A|B) peut différer de P(A)"},{l:"Formule des probabilités totales",v:"Si B₁,...,Bₙ forment une partition de Ω :\nP(A) = Σ P(A|Bᵢ)·P(Bᵢ)",n:"Très utile avec les arbres de probabilité"}],
        i:"🎲 A et B indépendants si P(A|B) = P(A). Alors P(A∩B) = P(A)·P(B)." },
      { h:"Variables aléatoires et loi binomiale", p:"Variable aléatoire X : loi P(X=k). Espérance E(X), variance V(X). Loi binomiale B(n,p) : n répétitions indépendantes.",
        f:[{l:"Loi binomiale B(n,p)",v:"P(X=k) = Cₙᵏ · pᵏ · (1−p)ⁿ⁻ᵏ\nE(X) = np  |  V(X) = np(1−p)",n:"n = nombre d'épreuves, p = probabilité de succès"},{l:"Coefficients binomiaux",v:"Cₙᵏ = n! / (k!·(n−k)!)",n:"'k parmi n' — s'énumère avec le triangle de Pascal"}],
        i:"📊 E(X)=np pour B(n,p). Si n=1 : loi de Bernoulli. Cₙ⁰=Cₙⁿ=1, Cₙ¹=n." }
    ], k:["P(A|B)=P(A∩B)/P(B)","Formule probabilités totales","Indépendance : P(A∩B)=P(A)P(B)","Binomiale : P(X=k)=Cₙᵏpᵏ(1−p)ⁿ⁻ᵏ","E(X)=np, V(X)=np(1−p)"] },

  { t:"Géométrie dans l'espace", tag:"Maths · Ch.M8", dur:"22 min",
    s:[
      { h:"Vecteurs et produit scalaire dans l'espace", p:"L'espace est muni d'un repère (O;i⃗,j⃗,k⃗). Produit scalaire, orthogonalité, distances.",
        f:[{l:"Produit scalaire",v:"u⃗·v⃗ = x₁x₂ + y₁y₂ + z₁z₂\n     = |u⃗|·|v⃗|·cos(θ)",n:"u⃗·v⃗ = 0 ⟺ u⃗ ⊥ v⃗"},{l:"Distance entre deux points",v:"AB = √((xB−xA)²+(yB−yA)²+(zB−zA)²)",n:"Distance euclidienne dans l'espace"}],
        i:"📐 Produit scalaire nul ⟺ vecteurs perpendiculaires. Très utile pour vérifier l'orthogonalité." },
      { h:"Plans et droites — équations", p:"Plan par un point A(xA,yA,zA) avec vecteur normal n⃗(a,b,c) : a(x−xA)+b(y−yA)+c(z−zA)=0.",
        f:[{l:"Équation d'un plan",v:"ax + by + cz + d = 0\nn⃗ = (a, b, c) est vecteur normal",n:"d = −(a·xA + b·yA + c·zA)"},{l:"Distance d'un point M(x₀,y₀,z₀) au plan",v:"d = |ax₀+by₀+cz₀+d| / √(a²+b²+c²)",n:"Formule de la distance point-plan"}],
        i:"🔍 Méthode : 1) Trouver n⃗ normal. 2) Utiliser un point du plan. 3) Écrire n⃗·PM⃗=0 → équation." }
    ], k:["u⃗·v⃗=x₁x₂+y₁y₂+z₁z₂","u⃗·v⃗=0 ⟺ perpendiculaires","Plan : ax+by+cz+d=0","n⃗=(a,b,c) vecteur normal","Distance point-plan"] }
];

/* ============================================================
   QUIZ DATA — Physique (3 questions × 19) + Maths (3 questions × 8)
   ============================================================ */
const PQ = [
  [{q:"Un objet en MCU : rayon R=5m, v=10m/s. Accélération centripète ?",o:["50 m/s²","20 m/s²","2 m/s²","5 m/s²"],a:1,e:"a=v²/R=100/5=20 m/s²"},{q:"MRUA signifie que l'accélération est :",o:["Nulle","Variable","Constante","Infinie"],a:2,e:"MRUA = Mouvement Rectiligne Uniformément Accéléré → a = constante."},{q:"La vitesse instantanée v⃗ est définie par :",o:["Δx/Δt","dOM⃗/dt","2πR/T","F/m"],a:1,e:"v⃗=dOM⃗/dt : dérivée du vecteur position par rapport au temps."}],
  [{q:"Masse 3 kg, ΣF=15 N. Accélération ?",o:["45 m/s²","5 m/s²","0,2 m/s²","18 m/s²"],a:1,e:"a=ΣF/m=15/3=5 m/s²"},{q:"Chute libre depuis le repos, v après 2s (g=10) ?",o:["5 m/s","10 m/s","20 m/s","40 m/s"],a:2,e:"v=gt=10×2=20 m/s"},{q:"3ème loi de Newton : F⃗₁/₂ = ?",o:["ma⃗","F⃗₂/₁","−F⃗₂/₁","mg"],a:2,e:"F⃗₁/₂=−F⃗₂/₁ : forces d'interaction égales et opposées."}],
  [{q:"Force 10N, déplacement 4m, même direction. Travail ?",o:["2,5 J","14 J","40 J","6 J"],a:2,e:"W=F·d·cos(0°)=10×4=40 J"},{q:"Masse 2kg, v=6m/s. Énergie cinétique ?",o:["12 J","6 J","36 J","72 J"],a:2,e:"Ec=½mv²=½×2×36=36 J"},{q:"Théorème TEC : ΔEc = ?",o:["½mv²","mgh","ΣW des forces","F·v"],a:2,e:"ΔEc=ΣW : variation d'énergie cinétique = somme des travaux."}],
  [{q:"Force gravitationnelle proportionnelle à :",o:["m₁+m₂","m₁×m₂","m₁/m₂","m₁m₂/d"],a:1,e:"F=Gm₁m₂/d² : proportionnelle au produit des masses."},{q:"T²/r³ = ? (3ème loi Kepler)",o:["GM","4π²/(GM)","GM/4π²","2π/GM"],a:1,e:"T²/r³=4π²/(GM)=cste pour tous les satellites."},{q:"Satellite géostationnaire : période T = ?",o:["1 heure","24 heures","7 jours","1 mois"],a:1,e:"Géostationnaire : T=24h, orbite équatoriale → reste fixe par rapport à la Terre."}],
  [{q:"Électron dans E⃗ uniforme. La force est :",o:["Dans le sens de E⃗","Dans le sens opposé à E⃗","Nulle","Perpendiculaire à E⃗"],a:1,e:"F⃗=qE⃗=−eE⃗ → sens opposé à E⃗ (q<0)."},{q:"Plaques séparées d=2cm, U=100V. Champ E ?",o:["200 V/m","5000 V/m","0,02 V/m","50 V/m"],a:1,e:"E=U/d=100/0,02=5000 V/m"},{q:"Mouvement entre plaques parallèles :",o:["Circulaire","Parabolique","Rectiligne uniforme","Sinusoïdal"],a:1,e:"MRU selon x (v₀ constant) + MRUA selon y → trajectoire parabolique."}],
  [{q:"Force de Lorentz sur une particule immobile dans B⃗ ?",o:["qvB","Nulle","qvBsinθ","qB"],a:1,e:"F=qvBsinθ. Si v=0 → F=0. La force de Lorentz nécessite un mouvement."},{q:"Rayon de la trajectoire circulaire dans B⃗ ?",o:["qB/mv","mv/(qB)","mqv/B","qBv/m"],a:1,e:"r=mv/(qB) : à connaître absolument."},{q:"La force de Lorentz effectue-t-elle un travail ?",o:["Oui, toujours","Non, jamais","Parfois","Si B est fort"],a:1,e:"F⊥v⃗ → W=F·v·cos90°=0. La force de Lorentz ne travaille jamais."}],
  [{q:"Pendule L=1m, g=10m/s². Période ?",o:["2π/10 s","2π/√10 ≈ 1,99 s","√10 s","π s"],a:1,e:"T=2π√(L/g)=2π√(1/10)=2π/√10≈1,99s"},{q:"Doubler la masse d'un oscillateur ressort-masse multiplie T par :",o:["2","4","√2","½"],a:2,e:"T=2π√(m/k). m→2m : T_new=2π√(2m/k)=√2·T."},{q:"À x=0 (position d'équilibre), l'énergie cinétique Ec est :",o:["Nulle","Maximale","Égale à Ep","Minimale"],a:1,e:"À x=0 : Ep=½k×0²=0. Toute l'énergie est cinétique → Ec maximale."}],
  [{q:"Relation fondamentale du condensateur :",o:["u=L·di/dt","i=C·du/dt","Q=U/C","i=U/R"],a:1,e:"i=C·du/dt : le courant est proportionnel à la variation de tension."},{q:"τ=RC avec R=1kΩ, C=100µF ?",o:["0,1 s","10 s","1 ms","100 s"],a:0,e:"τ=RC=1000×100×10⁻⁶=0,1 s"},{q:"Énergie dans condensateur chargé à U :",o:["CU","CU²","½CU²","U²/C"],a:2,e:"Ec=½CU². Formule fondamentale à retenir."}],
  [{q:"Relation fondamentale de la bobine :",o:["i=C·du/dt","u=L·di/dt","Q=LI","u=Ri"],a:1,e:"u_L=L·di/dt. La tension est proportionnelle à la variation du courant."},{q:"Constante de temps d'un circuit RL :",o:["RL","R/L","L/R","1/(RL)"],a:2,e:"τ_L=L/R. En secondes si L en Henrys et R en Ohms."},{q:"Énergie magnétique stockée dans une bobine :",o:["Li","½Li²","Li²","L²i"],a:1,e:"Em=½Li². Analogue à l'énergie cinétique ½mv²."}],
  [{q:"Pulsation propre d'un circuit LC :",o:["√(LC)","1/√(LC)","LC","1/(2π√LC)"],a:1,e:"ω₀=1/√(LC). Fréquence propre : f₀=ω₀/(2π)."},{q:"La résonance d'un circuit RLC se produit quand :",o:["Fréquence très élevée","f imposée = f₀","Fréquence très basse","R est grand"],a:1,e:"Résonance à f=f₀ : amplitude maximale, impédance minimale = R."},{q:"Si R augmente dans RLC, le facteur Q=(1/R)√(L/C) :",o:["Augmente","Diminue","Reste constant","Dépend de C"],a:1,e:"Q=1/R×√(L/C) : si R↑ → Q↓. Résonance moins sélective, plus amortie."}],
  [{q:"Dans le noyau ²⁷₁₃Al : nombre de neutrons ?",o:["13","27","14","40"],a:2,e:"N=A−Z=27−13=14 neutrons."},{q:"Deux isotopes ont obligatoirement le même :",o:["Nombre de masse A","Nombre de neutrons N","Numéro atomique Z","Masse atomique"],a:2,e:"Isotopes : même Z (même élément chimique), A différents."},{q:"Défaut de masse Δm = ?",o:["m_noyau−Zmp−Nmn","Zmp+Nmn−m_noyau","Amp−m_noyau","m_noyau/A"],a:1,e:"Δm=Zmp+Nmn−m_noyau > 0. Représente l'énergie de liaison."}],
  [{q:"Désintégration alpha : que perd le noyau fils ?",o:["Z+2 et A+4","Z−2 et A−4","Z−1 et A","Z+1 et A"],a:1,e:"Désintégration α : perte de ⁴₂He → A perd 4 et Z perd 2."},{q:"Après 3 demi-vies, fraction restante de l'échantillon ?",o:["1/3","1/6","1/8","1/9"],a:2,e:"N=N₀/2ⁿ. n=3 : N=N₀/8. Il reste 1/8 de l'échantillon initial."},{q:"Loi de décroissance radioactive :",o:["N=N₀(1−e^(−λt))","N=N₀e^(λt)","N=N₀e^(−λt)","N=N₀/λt"],a:2,e:"N(t)=N₀·e^(−λt) : décroissance exponentielle."}],
  [{q:"Dans une fission nucléaire, un noyau lourd :",o:["Absorbe des électrons","Se divise en fragments légers + neutrons","Fusionne avec un autre noyau","Émet uniquement du γ"],a:1,e:"Fission : noyau lourd + neutron → fragments légers + neutrons + énergie."},{q:"²³⁵U + n → ¹⁴¹Ba + ⁹²Kr + x·n. x = ?",o:["1","2","3","4"],a:2,e:"Conservation de A : 235+1=141+92+3×1. x=3."},{q:"Q=Δm·c² > 0 signifie que la réaction :",o:["Absorbe de l'énergie","Libère de l'énergie","Est impossible","Est endoénergétique"],a:1,e:"Q>0 : m_réactifs > m_produits → la différence Δm est convertie en énergie libérée."}],
  [{q:"pH d'une solution de HCl à 0,001 mol/L ?",o:["3","11","7","1"],a:0,e:"HCl fort : [H₃O⁺]=0,001=10⁻³. pH=−log(10⁻³)=3."},{q:"Produit ionique de l'eau à 25°C : Ke = ?",o:["7","10⁻⁷","10⁻¹⁴","14"],a:2,e:"Ke=[H₃O⁺][OH⁻]=10⁻¹⁴ à 25°C."},{q:"NaOH à 0,01 mol/L. pH = ?",o:["2","7","12","14"],a:2,e:"[OH⁻]=0,01=10⁻² → [H₃O⁺]=Ke/[OH⁻]=10⁻¹²→ pH=12."}],
  [{q:"Acide faible pKa=5. À pH=7, quelle forme prédomine ?",o:["AH","A⁻","Les deux à égalité","Impossible à dire"],a:1,e:"pH > pKa (7>5) → A⁻ prédomine."},{q:"pKa + pKb = ?",o:["7","1","14","Ke"],a:2,e:"pKa+pKb=pKe=14 à 25°C pour un couple acide/base conjugué."},{q:"Au point demi-équivalence d'un dosage, pH = ?",o:["7","pKe/2","pKa","pKb"],a:2,e:"Au demi-équivalent : [AH]=[A⁻] → log([A⁻]/[AH])=0 → pH=pKa."}],
  [{q:"Dosage : 20 mL de HCl par NaOH 0,1mol/L, VE=10mL. Ca = ?",o:["0,05 mol/L","0,1 mol/L","0,2 mol/L","0,02 mol/L"],a:0,e:"Ca=CbVb/Va=0,1×10/20=0,05 mol/L."},{q:"Dosage acide faible / base forte. pH à l'équivalence ?",o:["=7","<7",">7","Impossible à prévoir"],a:2,e:"A⁻ (base conjuguée) est basique → pH>7 à l'équivalence."},{q:"La saponification = ?",o:["Hydrolyse acide d'un ester","Hydrolyse par NaOH d'un ester","Estérification d'un acide","Neutralisation acide-base"],a:1,e:"Saponification = hydrolyse par base forte (NaOH). Totale et irréversible."}],
  [{q:"Oxydation ménagée d'un alcool secondaire → ?",o:["Aldéhyde","Cétone","Acide carboxylique","Rien (non oxydable)"],a:1,e:"Alcool secondaire → cétone. S'arrête là en oxydation ménagée."},{q:"Alcool primaire peut être oxydé en :",o:["Cétone puis acide","Aldéhyde puis acide carboxylique","Ester directement","Rien"],a:1,e:"Primaire → aldéhyde (oxydation partielle) → acide carboxylique (oxydation totale)."},{q:"Alcool tertiaire par oxydation ménagée :",o:["Aldéhyde","Cétone","Acide","Non oxydable"],a:3,e:"Alcool tertiaire : non oxydable par oxydation ménagée."}],
  [{q:"Groupe fonctionnel d'un aldéhyde ?",o:["−OH","−COOH","−CHO","C=O en milieu de chaîne"],a:2,e:"Aldéhyde : −CHO (carbone carbonyle en bout de chaîne)."},{q:"Test de Fehling avec un aldéhyde → ?",o:["Dépôt argenté","Précipité rouge brique","Aucune réaction","Dégagement gazeux"],a:1,e:"Aldéhyde réduit Cu²⁺ en Cu₂O (précipité rouge brique). Cétone : pas de réaction."},{q:"La cétone réagit-elle avec le réactif de Tollens ?",o:["Oui, miroir d'argent","Oui, précipité noir","Non","Seulement à chaud"],a:2,e:"Cétone non réductrice : ne réagit pas avec Tollens ni Fehling."}],
  [{q:"La réaction d'estérification est :",o:["Totale et rapide","Limitée et lente","Totale et lente","Rapide et irréversible"],a:1,e:"Estérification : lente, limitée (équilibre), athermique."},{q:"La saponification se distingue de l'hydrolyse acide car elle est :",o:["Plus lente","Réversible","Totale et irréversible","Moins efficace"],a:2,e:"Saponification par NaOH : totale (K→∞) et irréversible. Hydrolyse acide : équilibre."},{q:"Chimiquement, un savon est :",o:["Un alcool gras","Un ester","Un carboxylate de sodium (R−COONa)","Un acide gras libre"],a:2,e:"Savon = R−COONa = carboxylate de sodium. Obtenu par saponification des corps gras."}]
];

const MQ = [
  [{q:"lim(sin x / x) quand x→0 = ?",o:["0","1","∞","−1"],a:1,e:"Limite fondamentale : lim(sinx/x)=1 quand x→0."},{q:"Le TVI garantit f(x)=0 a une solution si f est continue et :",o:["f est dérivable","f(a)·f(b) < 0","f est croissante","f(a)=f(b)=0"],a:1,e:"TVI : f continue sur [a,b] et f(a)·f(b)<0 → ∃c∈]a,b[ : f(c)=0."},{q:"f est continue en a si :",o:["f′(a) existe","lim f(x) quand x→a = f(a)","f(a) > 0","f est bornée"],a:1,e:"Continuité en a : lim_{x→a} f(x) = f(a)."}],
  [{q:"(ln x)′ = ?",o:["1/x","ln x","x·ln x","−1/x"],a:0,e:"(lnx)′=1/x pour x>0."},{q:"(u/v)′ = ?",o:["u′/v′","(u′v+uv′)/v²","(u′v−uv′)/v²","u′/v"],a:2,e:"(u/v)′=(u′v−uv′)/v²."},{q:"f′(a)=0 et f′ change de signe − vers + en a → ?",o:["Maximum local","Minimum local","Point d'inflexion","Aucun extremum"],a:1,e:"f′ change de − à + → minimum local en a."}],
  [{q:"∫eˣ dx = ?",o:["eˣ+C","xeˣ+C","eˣ/x+C","e^(x+1)+C"],a:0,e:"∫eˣdx=eˣ+C. La dérivée de eˣ est eˣ."},{q:"∫[0 ; 1] x dx = ?",o:["0","1","½","2"],a:2,e:"[x²/2]₀¹=1/2−0=½."},{q:"Intégration par parties (IPP) : ∫u·v′dx = ?",o:["[u·v]+∫u′·v","[u·v]−∫u′·v","u′·v′","∫u·∫v"],a:1,e:"IPP : ∫uv′=[uv]−∫u′v."}],
  [{q:"Solution générale de y′+2y=0 est :",o:["Ce^(2x)","Ce^(−2x)","C+2x","Ce^(x/2)"],a:1,e:"y′+ay=0 → y=Ce^(−ax). Ici a=2 → y=Ce^(−2x)."},{q:"Condition initiale y(0)=3 dans y=Ce^(−2x). C=?",o:["3","−3","6","1/3"],a:0,e:"y(0)=Ce^0=C=3."},{q:"Solution particulière de y′+ay=b (a≠0) est :",o:["b","b/a","a/b","−b/a"],a:1,e:"Partie particulière yₚ=b/a (constante qui vérifie a·yₚ=b)."}],
  [{q:"Suite géo, q=2, u₀=1. u₃ = ?",o:["6","8","4","3"],a:1,e:"u₃=u₀·q³=1×2³=8."},{q:"Somme S=1+2+4+...+2¹⁰ = ?",o:["2¹¹−1","2¹⁰","2¹¹","512"],a:0,e:"S=1×(1−2¹¹)/(1−2)=2¹¹−1=2047."},{q:"Suite arithmétique r=3, u₀=2. u₅=?",o:["17","15","13","20"],a:0,e:"u₅=u₀+5r=2+15=17."}],
  [{q:"i² = ?",o:["1","−1","i","0"],a:1,e:"i est l'unité imaginaire : i²=−1."},{q:"|3+4i| = ?",o:["5","7","12","3"],a:0,e:"|z|=√(3²+4²)=√25=5."},{q:"arg(z₁·z₂) = ?",o:["arg(z₁)×arg(z₂)","arg(z₁)+arg(z₂)","arg(z₁)−arg(z₂)","arg(z₁)/arg(z₂)"],a:1,e:"arg(z₁z₂)=arg(z₁)+arg(z₂) : la multiplication complexe additionne les arguments."}],
  [{q:"P(A|B) = ?",o:["P(A∩B)/P(A)","P(A∩B)/P(B)","P(A)·P(B)","P(A)+P(B)"],a:1,e:"P(A|B)=P(A∩B)/P(B) : probabilité de A sachant B."},{q:"Loi binomiale B(10, 0,5). E(X) = ?",o:["2,5","10","5","0,5"],a:2,e:"E(X)=np=10×0,5=5."},{q:"C₄² = ?",o:["4","6","8","12"],a:1,e:"C₄²=4!/(2!·2!)=24/4=6."}],
  [{q:"u⃗·v⃗=0 signifie que u⃗ et v⃗ sont :",o:["Colinéaires","Perpendiculaires","De même norme","Égaux"],a:1,e:"Produit scalaire nul ⟺ vecteurs perpendiculaires."},{q:"Plan ax+by+cz+d=0 : vecteur normal ?",o:["(d,d,d)","(a,b,c)","(b,c,a)","(1,1,1)"],a:1,e:"n⃗=(a,b,c) est le vecteur normal au plan."},{q:"Distance du point P(1,0,0) au plan x+y+z=3 :",o:["2√3/3","3","√3","1"],a:0,e:"d=|1+0+0−3|/√(1+1+1)=2/√3=2√3/3≈1,15."}]
];

/* ============================================================
   SUJETS BAC PAR DÉFAUT (12 physique + 6 maths)
   ============================================================ */
const SUJETS_DEFAULT = [
  {id:"bac2023-p",type:"phys",titre:"BAC-D 2023 — Sciences Physiques (1er tour)",annee:"2023",desc:"Mécanique (chute libre, plan incliné), radioactivité (²²⁶Ra), condensateur RC, estérification.",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/sujets-de-terminale-d/sujets-bac-d-burkina-faso/",corrige:["Partie 1 — Mécanique : PFD sur le plan incliné. a=gsinθ−µgcosθ. Chute libre : y=½gt², ax=0.","Partie 2 — Nucléaire : ²²⁶₈₈Ra → ²²²₈₆Rn + ⁴₂He. Vérifier A:226=222+4 ✓ Z:88=86+2 ✓. Loi N(t)=N₀e^(−λt), t½=1600 ans.","Partie 3 — Condensateur : u(t)=E(1−e^(−t/RC)). Lire τ=RC à u=0,63E. Énergie finale Ec=½CU².","Partie 4 — Estérification : CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O. K≈4, taux≈67% avec réactifs purs."]},
  {id:"bac2022-p",type:"phys",titre:"BAC-D 2022 — Sciences Physiques (1er tour)",annee:"2022",desc:"Oscillations mécaniques (pendule), circuit RLC (résonance), radioactivité (³²P), solutions aqueuses.",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/sujets-de-terminale-d/sujets-bac-d-burkina-faso/",corrige:["Partie 1 — Pendule : T₀=2π√(L/g) → calculer L. Énergie Em=½kXm² (ressort) ou Em=mgL(1−cosθm).","Partie 2 — RLC : ω₀=1/√(LC). Résonance à f=f₀. Q=(1/R)√(L/C). Amortissement si R grand.","Partie 3 — ³²P désintégration β⁻ : ³²₁₅P → ³²₁₆S + e⁻ + ν̄. t½=14,3 jours. λ=ln2/t½.","Partie 4 — pH CH₃COOH (pKa=4,8) à 0,1 mol/L : pH≈½(4,8−log0,1)=½(4,8+1)=2,9."]},
  {id:"bac2021-p",type:"phys",titre:"BAC-D 2021 — Sciences Physiques",annee:"2021",desc:"Champ magnétique (Lorentz, cyclotron), condensateur (charge-décharge), couples acide/base, alcools.",pdf:"https://fasoeducation.bf/espace_eleves/annales/terminale/annales_sciences_physiques_tle_d.pdf",corrige:["Partie 1 — Champ B : r=mv/(qB). Calculer masse depuis r mesuré. T=2πm/(qB) indépendant de v.","Partie 2 — Condensateur décharge : u=U₀e^(−t/RC). Lire τ à u=0,37U₀. Énergie initiale Ec=½CU₀².","Partie 3 — pH : Ka(CH₃COOH)=10^(−pKa). pH=½(pKa−logCa). Zone prédominance : pH<pKa → AH.","Partie 4 — Alcool : identifier primaire/secondaire par position −OH. Tests Fehling/Tollens sur produit d'oxydation."]},
  {id:"bac2020-p",type:"phys",titre:"BAC-D 2020 — Sciences Physiques",annee:"2020",desc:"Lancement oblique, bobine RL, fission ²³⁵U, chimie organique (estérification).",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/sujets-de-terminale-d/sujets-bac-d-burkina-faso/",corrige:["Partie 1 — Lancement oblique : x=v₀cosθ·t, y=v₀sinθ·t−½gt². Portée=v₀²sin2θ/g. Max à θ=45°.","Partie 2 — Bobine RL : i(t)=I_max(1−e^(−t/τ_L)), τ_L=L/R, I_max=E/R.","Partie 3 — Fission : Δm=m(U)+m(n)−m(Ba)−m(Kr)−3m(n). Q=Δm×c². 1u=1,66×10⁻²⁷kg.","Partie 4 — Identifier acide+alcool. Écrire équation. Calculer taux d'avancement à l'équilibre."]},
  {id:"bac2019-p",type:"phys",titre:"BAC-D 2019 — Sciences Physiques (1er tour)",annee:"2019",desc:"Déflexion électrique, circuit LC oscillations, ²¹⁰Bi radioactivité, dosage acide-base.",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/sujets-de-terminale-d/sujets-bac-d-burkina-faso/",corrige:["Partie 1 — Déflexion : y=qEL²/(2mv₀²). Angle de sortie tanα=qEL/(mv₀²).","Partie 2 — LC : ω₀=1/√(LC), T₀=2π√(LC). Énergie totale E=½Li²_max=½CU²_max.","Partie 3 — ²¹⁰₈₃Bi → ²¹⁰₈₄Po + β⁻. N(t)=N₀e^(−λt). t½=ln2/λ≈5 jours.","Partie 4 — Dosage HCl/NaOH : Ca·Va=Cb·Vb. pH=7 équivalence. Indicateur hélianthine ou BBT."]},
  {id:"bac2018-p",type:"phys",titre:"BAC-D 2018 — Sciences Physiques",annee:"2018",desc:"Satellite géostationnaire, condensateur RC, tampon pH, chimie organique (ester).",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/sujets-de-terminale-d/sujets-bac-d-burkina-faso/",corrige:["Partie 1 — Géostationnaire : T=24h=86400s. T²/r³=4π²/(GM) → r. h=r−R_Terre. v=2πr/T.","Partie 2 — RC : τ=RC. À 2τ : u=E(1−e⁻²)≈0,865E. Énergie Ec=½CU².","Partie 3 — Tampon : pH=pKa+log([A⁻]/[AH]). Calculer [A⁻] et [AH] après mélange.","Partie 4 — Identifier l'ester R−COO−R′. Nommer acide (R−COOH) et alcool (R′−OH)."]},
  {id:"bac2017-p",type:"phys",titre:"BAC-D 2017 — Sciences Physiques",annee:"2017",desc:"Oscillations mécaniques (ressort, énergie), décroissance radioactive, acides faibles.",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/sujets-de-terminale-d/sujets-bac-d-burkina-faso/",corrige:["Partie 1 — Ressort : T=2π√(m/k). x(t)=Xmcos(ω₀t+φ). Em=½kXm²=cste.","Partie 2 — Radioactivité : A₀=λN₀. A(t)=A₀e^(−λt). Activité en Becquerel (Bq=s⁻¹).","Partie 3 — Acide faible : pH=½(pKa−logCa). Taux ionisation α=[A⁻]/Ca. α↑ si Ca↓.","Partie 4 — Tests Tollens et Fehling pour identifier aldéhyde vs cétone."]},
  {id:"bac2016-p",type:"phys",titre:"BAC-D 2016 — Sciences Physiques",annee:"2016",desc:"Mouvement parabolique, bobine inductive, noyau (énergie de liaison), alcools et oxydation.",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/sujets-de-terminale-d/sujets-bac-d-burkina-faso/",corrige:["Partie 1 — Parabolique : vx=v₀cosθ=cste, vy=v₀sinθ−gt. Portée max à θ=45°.","Partie 2 — Bobine : u=L·di/dt. i(t)=Imax(1−e^(−Rt/L)). Em_final=½LImax².","Partie 3 — El=Δm·c² avec Δm=Zmp+Nmn−m_noyau. El/A pour comparer stabilité.","Partie 4 — K₂Cr₂O₇/H⁺ + alcool primaire → aldéhyde (puis acide). Coloration orange→verte."]},
  {id:"bac2015-p",type:"phys",titre:"BAC-D 2015 — Sciences Physiques",annee:"2015",desc:"Champ électrique (oscilloscope), circuit LC (résonance), désintégrations radioactives, dosage.",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/sujets-de-terminale-d/sujets-bac-d-burkina-faso/",corrige:["Partie 1 — Oscilloscope : E=U/d. Déflexion y=qEL²/(2mv₀²). Vitesse sortie par énergie.","Partie 2 — LC : f₀=1/(2π√LC). Courant max et tension aux bornes de L et C à la résonance.","Partie 3 — Écrire équations désintégrations. Calculer t½ depuis N(t)/N₀ donné.","Partie 4 — Saut de pH à l'équivalence. Choisir indicateur adapté. Ca·Va=Cb·Vb."]},
  {id:"bac2014-p",type:"phys",titre:"BAC-D 2014 — Sciences Physiques",annee:"2014",desc:"Plan incliné avec frottement, condensateur énergie, mélange acides, estérification.",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/sujets-de-terminale-d/sujets-bac-d-burkina-faso/",corrige:["Partie 1 — Plan incliné avec frottement : ΣFx=ma. Psinα−µmgcosα=ma. Calculer a puis v.","Partie 2 — Condensateur : Énergie initiale ½CU₁², finale ½CU₂². ΔE=énergie dissipée par R.","Partie 3 — Mélange acide fort + faible : [H₃O⁺]_total=[H₃O⁺]_fort+[H₃O⁺]_faible.","Partie 4 — Estérification : K=[ester]²/([acide][alcool]) si équimolaires. Taux si excès d'un réactif."]},
  {id:"bac2013-p",type:"phys",titre:"BAC-D 2013 — Sciences Physiques",annee:"2013",desc:"Satellite (Kepler), champ magnétique (cyclotron), désintégrations α et β, acides/bases.",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/sujets-de-terminale-d/sujets-bac-d-burkina-faso/",corrige:["Partie 1 — Kepler : T²/r³=4π²/(GM). r→h=r−R. Géostationnaire : r≈42×10⁶m.","Partie 2 — Cyclotron : r=mv/(qB). Énergie cinétique Ec=q²B²r²/(2m).","Partie 3 — ²¹⁰Po (α)→²⁰⁶Pb. Tracer N(t). t½ graphiquement. Activité A=λN.","Partie 4 — Tampon CH₃COONa/CH₃COOH : pH=pKa+log([A⁻]/[AH])."]},
  {id:"bac2012-p",type:"phys",titre:"BAC-D 2012 — Sciences Physiques",annee:"2012",desc:"Sélecteur vitesse (E et B), oscillations mécaniques, fusion nucléaire, acide carboxylique.",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/sujets-de-terminale-d/sujets-bac-d-burkina-faso/",corrige:["Partie 1 — Sélecteur v=E/B (qE=qvB). Dans B seul : r=mv/(qB). Calcul m ou q.","Partie 2 — Pendule vs ressort. Comparer périodes. Em=½kXm²=½mv²_max.","Partie 3 — Fusion ²H+³H→⁴He+n. Δm=(m₂H+m₃H)−(m₄He+mn). Q=Δmc².","Partie 4 — Acide carboxylique −COOH. Estérification avec éthanol. Nommer ester."]},
  {id:"bac2023-m",type:"maths",titre:"BAC-D 2023 — Mathématiques (1er tour)",annee:"2023",desc:"Analyse (limites, étude de fonction), suites récurrentes, probabilités (loi binomiale), complexes.",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/",corrige:["Partie 1 — Analyse : Lever indéterminations. f′. Tableau de variations. Asymptotes obliques.","Partie 2 — Suite récurrente : Monotonie par uₙ₊₁−uₙ. Bornée. Convergente. Trouver l=f(l).","Partie 3 — Loi binomiale B(n,p). P(X≥k)=1−P(X<k). E(X)=np.","Partie 4 — Complexes : module, argument, forme expo. Résoudre z²+pz+q=0 dans ℂ."]},
  {id:"bac2022-m",type:"maths",titre:"BAC-D 2022 — Mathématiques",annee:"2022",desc:"Intégration (IPP, aires), équations différentielles (y′+ay=b), nombres complexes, géométrie espace.",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/",corrige:["Partie 1 — IPP : ∫xlnxdx. Poser u=lnx, v′=x. [x²lnx/2]−∫x/2dx=[x²lnx/2]−x²/4+C.","Partie 2 — y′+2y=4. yₕ=Ce^(−2x), yₚ=2. Générale y=Ce^(−2x)+2. Condition initiale → C.","Partie 3 — z=a+ib. Module. Argument. Forme exponentielle re^(iθ).","Partie 4 — Plan par 3 points A,B,C. Vecteurs AB⃗,AC⃗. Normal n⃗=AB⃗×AC⃗. Équation plan."]},
  {id:"bac2021-m",type:"maths",titre:"BAC-D 2021 — Mathématiques",annee:"2021",desc:"Étude de fonction f(x)=xe^(−x), suites géométriques, probabilités conditionnelles, équations diff.",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/",corrige:["Partie 1 — f(x)=xe^(−x) : f′=(1−x)e^(−x). f′>0 sur ]−∞;1[. Maximum en x=1 : f(1)=1/e.","Partie 2 — Suite géo : identifier q et u₀. uₙ=u₀qⁿ. Sₙ=u₀(1−qⁿ⁺¹)/(1−q).","Partie 3 — P(A|B)=P(A∩B)/P(B). Arbre de probabilité. Formule de Bayes.","Partie 4 — y′+3y=6, y(0)=4. y=Ce^(−3x)+2. y(0)=C+2=4 → C=2. y=2e^(−3x)+2."]},
  {id:"bac2020-m",type:"maths",titre:"BAC-D 2020 — Mathématiques",annee:"2020",desc:"Limites et TVI, dérivées et variations, intégration (calcul d'aires), racines carrées complexes.",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/",corrige:["Partie 1 — TVI : f continue, f(a)<0, f(b)>0 → ∃c: f(c)=0. Dichotomie pour encadrer.","Partie 2 — f′, signe, variations. Tangente au point (a, f(a)) : y=f(a)+f′(a)(x−a).","Partie 3 — ∫[0,1](2x+1)dx=[x²+x]₀¹=2. Aire entre courbes.","Partie 4 — Racines de z=−5+12i. (a+ib)² : a²−b²=−5 et 2ab=12 et a²+b²=13. Solutions."]},
  {id:"bac2019-m",type:"maths",titre:"BAC-D 2019 — Mathématiques",annee:"2019",desc:"Suites (convergence), probabilités (urnes), complexes, géométrie dans l'espace.",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/",corrige:["Partie 1 — Suite : uₙ₊₁−uₙ>0 (croissante). Majorée par M. Donc converge. l=f(l).","Partie 2 — Urnes : P(A|B) par tableau croisé. Indépendance si P(A∩B)=P(A)P(B).","Partie 3 — Forme exponentielle z=re^(iθ). |z₁z₂|=|z₁||z₂|. arg(z₁z₂)=arg(z₁)+arg(z₂).","Partie 4 — Plan par point et vecteur normal. Distance point-plan d=|ax₀+by₀+cz₀+d|/√(a²+b²+c²)."]},
  {id:"bac2018-m",type:"maths",titre:"BAC-D 2018 — Mathématiques",annee:"2018",desc:"Analyse (étude complète), IPP, loi binomiale, équations différentielles appliquées.",pdf:"https://www.fomesoutra.com/sujet-corrige/secondaire-1/terminale-1/",corrige:["Partie 1 — f(x)=ln(x+1)/x : domaine, limites, f′, asymptote oblique.","Partie 2 — IPP : ∫xeˣdx. u=x, v′=eˣ. [xeˣ]−∫eˣdx=(x−1)eˣ+C.","Partie 3 — B(20,0,5). P(X=10)=C₂₀¹⁰(0,5)²⁰≈0,176. E(X)=10.","Partie 4 — Refroidissement : τT′+T=T_ext. T(t)=T_ext+(T₀−T_ext)e^(−t/τ). Trouver τ."]}
];

/* ============================================================
   VIDEOS PAR DÉFAUT (style Chaambane Mohamed Soibaha)
   ============================================================ */
const VIDEOS_DEFAULT = [
  {id:"v1",type:"phys",titre:"Correction BAC-D 2023 — Radioactivité : loi de décroissance",auteur:"Chaambane Mohamed Soibaha",url:"",thumb:""},
  {id:"v2",type:"phys",titre:"Correction BAC-D 2022 — Circuit RLC et Résonance",auteur:"Chaambane Mohamed Soibaha",url:"",thumb:""},
  {id:"v3",type:"phys",titre:"Correction BAC-D 2021 — Force de Lorentz et Cyclotron",auteur:"Chaambane Mohamed Soibaha",url:"",thumb:""},
  {id:"v4",type:"phys",titre:"Correction BAC-D 2020 — Lancement oblique (parabolique)",auteur:"Chaambane Mohamed Soibaha",url:"",thumb:""},
  {id:"v5",type:"maths",titre:"Correction BAC-D 2023 — Équations différentielles y′+ay=b",auteur:"Chaambane Mohamed Soibaha",url:"",thumb:""},
  {id:"v6",type:"maths",titre:"Correction BAC-D 2022 — Suites numériques et convergence",auteur:"Chaambane Mohamed Soibaha",url:"",thumb:""},
  {id:"v7",type:"maths",titre:"Correction BAC-D 2021 — Nombres complexes : module et argument",auteur:"Chaambane Mohamed Soibaha",url:"",thumb:""},
];

/* ============================================================
   STATE
   ============================================================ */
let curChap = 0, curSubj = 'p', curView = 'home';
let quizSt = { q:0, score:0, answered:false, done:false };
let chatHist = [];
let readSet = new Set();
let curUser = null;
let logoClicks = 0, logoTimer = null;
let subFilter = 'all', vidFilter = 'all';
let adminVideos = [...VIDEOS_DEFAULT];
let adminSujets = [...SUJETS_DEFAULT];

/* ============================================================
   APP OBJECT — all public methods called from HTML
   ============================================================ */
const APP = {

  /* ===== AUTH ===== */
  switchAuthTab(t) {
    document.getElementById('tab-login').classList.toggle('active', t==='login');
    document.getElementById('tab-register').classList.toggle('active', t==='register');
    document.getElementById('form-login').style.display = t==='login' ? 'block' : 'none';
    document.getElementById('form-register').style.display = t==='register' ? 'block' : 'none';
    document.getElementById('auth-error').style.display = 'none';
  },

  _authErr(msg) {
    const e = document.getElementById('auth-error');
    e.textContent = msg; e.style.display = 'block';
  },

  async doLogin() {
    const etab = document.getElementById('login-etab').value.trim();
    const wa = document.getElementById('login-wa').value.trim().replace(/\s/g,'');
    if (!etab || !wa) { this._authErr('Veuillez remplir tous les champs.'); return; }
    const u = await ST.get(wa);
    if (!u) { this._authErr('Compte introuvable. Vérifiez vos informations ou inscrivez-vous.'); return; }
    if (u.etablissement.toLowerCase() !== etab.toLowerCase()) { this._authErr('Établissement incorrect.'); return; }
    if (u.suspended) {
      document.getElementById('auth-screen').style.display = 'none';
      document.getElementById('suspended-screen').style.display = 'flex';
      return;
    }
    curUser = u;
    this._launch();
  },

  async doRegister() {
    const prenom = document.getElementById('reg-prenom').value.trim();
    const nom = document.getElementById('reg-nom').value.trim();
    const etab = document.getElementById('reg-etab').value.trim();
    const wa = document.getElementById('reg-wa').value.trim().replace(/\s/g,'');
    if (!prenom||!nom||!etab||!wa) { this._authErr('Veuillez remplir tous les champs.'); return; }
    if (!/^\d{8}$/.test(wa)) { this._authErr('Numéro WhatsApp invalide (8 chiffres requis).'); return; }
    const existing = await ST.get(wa);
    if (existing) { this._authErr('Ce numéro WhatsApp est déjà enregistré. Connectez-vous.'); return; }
    const u = { prenom, nom, etablissement:etab, whatsapp:wa, inscrit:new Date().toISOString(), suspended:false };
    await ST.set(wa, u);
    curUser = u;
    this._launch();
  },

  _launch() {
    document.getElementById('auth-screen').style.display = 'none';
    document.getElementById('suspended-screen').style.display = 'none';
    const ma = document.getElementById('main-app');
    ma.style.display = 'flex';
    document.getElementById('user-chip-name').textContent = curUser.prenom || 'Élève';
    const d = new Date(curUser.inscrit).toLocaleDateString('fr-FR');
    document.getElementById('home-info').innerHTML =
      `<strong>👤 ${curUser.prenom} ${curUser.nom}</strong> · ${curUser.etablissement}<br>` +
      `📱 WhatsApp : ${curUser.whatsapp} · Inscrit(e) le ${d}`;
    this.showView('home');
  },

  /* ===== THEME ===== */
  toggleTheme() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
    document.getElementById('theme-btn').textContent = isDark ? '🌙' : '☀️';
  },

  /* ===== NAV ===== */
  showView(v) {
    ['home','lesson','quiz','sujets','videos','ai'].forEach(id => {
      const el = document.getElementById('view-'+id);
      if (el) el.style.display = 'none';
      const nb = document.getElementById('nav-'+id);
      if (nb) nb.classList.remove('active');
    });
    const el = document.getElementById('view-'+v);
    if (el) el.style.display = 'flex';
    const nb = document.getElementById('nav-'+v);
    if (nb) nb.classList.add('active');
    curView = v;
    document.getElementById('sidebar').style.display = (v==='home'||v==='ai') ? 'none' : 'block';
    if (v==='lesson') this._renderLesson();
    if (v==='quiz') this._renderQuiz();
    if (v==='sujets') this._renderSujets(subFilter);
    if (v==='videos') this._renderVideos(vidFilter);
  },

  sel(n, s) {
    curChap = n; curSubj = s;
    document.querySelectorAll('.chapter-btn').forEach(b => b.classList.remove('active'));
    const id = (s==='m' ? 'mch-' : 'ch-') + n;
    const btn = document.getElementById(id);
    if (btn) btn.classList.add('active');
    quizSt = { q:0, score:0, answered:false, done:false };
    if (curView==='lesson') this._renderLesson();
    if (curView==='quiz') this._renderQuiz();
  },

  /* ===== LESSON ===== */
  _renderLesson() {
    const chapters = curSubj==='m' ? MC : PC;
    const ch = chapters[curChap];
    if (!ch) return;
    readSet.add(curSubj+'-'+curChap);
    this._updateProgress();
    const isMaths = curSubj === 'm';
    let html = `<div style="margin-bottom:18px">
      <div class="lesson-tag ${isMaths?'maths-tag':''}">${ch.tag}</div>
      <div class="lesson-title">${ch.t}</div>
      <div class="lesson-meta"><span>⏱ ${ch.dur}</span><span>📝 ${ch.s.length} sections</span></div>
    </div><div class="lesson-body">`;
    ch.s.forEach(sec => {
      html += `<h3 class="${isMaths?'mh':''}">${sec.h}</h3><p>${sec.p}</p>`;
      if (sec.f) sec.f.forEach(fo => {
        html += `<div class="formula-box ${isMaths?'maths':''}">
          <div class="formula-label">${fo.l}</div>
          <div class="formula">${fo.v}</div>
          <p>${fo.n}</p>
        </div>`;
      });
      if (sec.i) html += `<div class="info-box">${sec.i}</div>`;
    });
    html += `<div class="key-points"><h4>📌 Points clés à retenir</h4><ul>${ch.k.map(k=>`<li>${k}</li>`).join('')}</ul></div>`;
    html += `</div><div style="margin-top:18px;display:flex;gap:9px;flex-wrap:wrap">
      <button class="btn btn-primary" onclick="APP.showView('quiz')">⚡ Quiz sur ce chapitre</button>
      <button class="btn btn-outline" onclick="APP.showView('ai')">🤖 Poser une question</button>
    </div>`;
    document.getElementById('lesson-content').innerHTML = html;
  },

  _updateProgress() {
    const n = readSet.size, tot = PC.length + MC.length;
    document.getElementById('prog-val').textContent = n+'/'+tot;
    document.getElementById('prog-bar').style.width = (n/tot*100)+'%';
  },

  /* ===== QUIZ ===== */
  _renderQuiz() {
    const qs = (curSubj==='m' ? MQ : PQ)[curChap];
    const ch = (curSubj==='m' ? MC : PC)[curChap];
    const container = document.getElementById('quiz-container');
    if (!qs||!ch) { container.innerHTML='<p style="color:var(--muted)">Quiz non disponible pour ce chapitre.</p>'; return; }
    if (quizSt.done) {
      const pct = Math.round(quizSt.score/qs.length*100);
      container.innerHTML = `<div class="quiz-result">
        <div style="font-size:2.5rem">${pct===100?'🎯':pct>=66?'✅':'📖'}</div>
        <div class="result-score">${quizSt.score}/${qs.length}</div>
        <div class="result-label">${pct===100?'Parfait !':pct>=66?'Bien joué !':'Continue à réviser !'} (${pct}%)</div>
        <div style="font-size:.77rem;color:var(--muted);margin-bottom:16px">${ch.tag}</div>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
          <button class="btn btn-primary" onclick="quizSt={q:0,score:0,answered:false,done:false};APP._renderQuiz()">🔄 Recommencer</button>
          <button class="btn btn-outline" onclick="APP.showView('lesson')">📖 Revoir le cours</button>
        </div>
      </div>`;
      return;
    }
    const q = qs[quizSt.q];
    const L = ['A','B','C','D'];
    container.innerHTML = `
      <div style="margin-bottom:7px;font-family:'Space Mono',monospace;font-size:.66rem;color:var(--muted)">${ch.tag}</div>
      <div class="quiz-progress">
        <div class="quiz-bar"><div class="quiz-fill" style="width:${quizSt.q/qs.length*100}%"></div></div>
        <div class="quiz-count">${quizSt.q+1}/${qs.length}</div>
        <div class="quiz-score-badge">Score: ${quizSt.score}</div>
      </div>
      <div class="q-card">
        <div class="q-num">Question ${quizSt.q+1}</div>
        <div class="q-text">${q.q}</div>
        <div class="options">${q.o.map((opt,i)=>`<button class="opt-btn" id="opt-${i}" onclick="APP._selectOpt(${i})"><span class="opt-letter">${L[i]}</span>${opt}</button>`).join('')}</div>
        <div id="feedback" style="display:none"></div>
      </div>
      <div id="next-wrap" style="display:none;margin-top:3px">
        <button class="btn btn-primary" onclick="APP._nextQ()">${quizSt.q+1===qs.length?'Voir résultats →':'Question suivante →'}</button>
      </div>`;
  },

  _selectOpt(i) {
    if (quizSt.answered) return;
    quizSt.answered = true;
    const q = (curSubj==='m' ? MQ : PQ)[curChap][quizSt.q];
    const ok = i === q.a;
    if (ok) quizSt.score++;
    document.querySelectorAll('.opt-btn').forEach((b,idx) => {
      b.disabled = true;
      if (idx===q.a) b.classList.add('correct');
      if (idx===i && !ok) b.classList.add('wrong');
    });
    const fb = document.getElementById('feedback');
    fb.style.display = 'block';
    fb.className = 'feedback '+(ok?'correct':'wrong');
    fb.innerHTML = (ok ? '✅ Correct ! ' : '❌ Incorrect. ') + q.e;
    document.getElementById('next-wrap').style.display = 'block';
  },

  _nextQ() {
    quizSt.q++; quizSt.answered = false;
    if (quizSt.q >= (curSubj==='m' ? MQ : PQ)[curChap].length) quizSt.done = true;
    this._renderQuiz();
  },

  /* ===== SUJETS ===== */
  filterS(f) {
    subFilter = f;
    ['all','phys','maths'].forEach(id => document.getElementById('stab-'+id).classList.toggle('active', id===f));
    this._renderSujets(f);
  },

  _renderSujets(f) {
    const grid = document.getElementById('subjects-grid');
    const list = adminSujets.filter(s => f==='all' || s.type===f);
    if (!list.length) { grid.innerHTML='<p style="color:var(--muted);padding:20px">Aucun sujet disponible.</p>'; return; }
    grid.innerHTML = list.map(s => `
      <div class="subject-card ${s.type==='phys'?'phys':'mcard'}">
        <div class="subject-tags">
          <span class="stag ${s.type==='phys'?'phys':'maths'}">${s.type==='phys'?'⚛ Physique-Chimie':'📐 Mathématiques'}</span>
          <span class="stag year">📅 ${s.annee}</span>
        </div>
        <div class="subject-title">${s.titre}</div>
        <div class="subject-desc">${s.desc}</div>
        <div class="subject-actions">
          <a href="${s.pdf}" target="_blank" rel="noopener">📄 Télécharger PDF</a>
          <button onclick="APP._toggleCorrige('${s.id}')">✏️ Voir corrigé</button>
        </div>
        <div class="corrige-panel" id="corrige-${s.id}">
          <h4 class="${s.type==='maths'?'mh':''}">📝 Résumé du corrigé — ${s.titre}</h4>
          <div class="corrige-steps">${s.corrige.map(c=>`<div class="corrige-step">${c}</div>`).join('')}</div>
        </div>
      </div>`).join('');
  },

  _toggleCorrige(id) {
    document.getElementById('corrige-'+id)?.classList.toggle('open');
  },

  /* ===== VIDEOS ===== */
  filterV(f) {
    vidFilter = f;
    ['all','phys','maths'].forEach(id => document.getElementById('vtab-'+id).classList.toggle('active', id===f));
    this._renderVideos(f);
  },

  _ytId(url) {
    if (!url) return null;
    const m = url.match(/(?:v=|youtu\.be\/|embed\/)([^&?\/\s]+)/);
    return m ? m[1] : null;
  },

  _renderVideos(f) {
    const grid = document.getElementById('videos-grid');
    const list = adminVideos.filter(v => f==='all' || v.type===f);
    if (!list.length) {
      grid.innerHTML = `<div class="video-empty"><div class="em-icon">🎬</div><p>Aucune vidéo disponible.<br>L'administrateur peut en ajouter via le Panel Admin<br>(triple-clic sur le logo ⚛).</p></div>`;
      return;
    }
    grid.innerHTML = list.map(v => {
      const ytId = this._ytId(v.url);
      const thumbSrc = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '';
      const link = v.url ? `href="${v.url}" target="_blank" rel="noopener"` : '';
      const thumbInner = thumbSrc
        ? `<img src="${thumbSrc}" alt="${v.titre}" onerror="this.parentNode.innerHTML='<div class=\\'video-placeholder\\'><div class=\\'yt\\'>▶</div><span>${v.titre}</span></div>'">`
        : `<div class="video-placeholder"><div class="yt">▶</div><span>Lien vidéo non défini<br>Admin : ajouter via panel</span></div>`;
      return `<div class="video-card ${v.type==='phys'?'phys':'mv'}">
        <a ${link} class="video-thumb">
          ${thumbInner}
          <div class="play-overlay"><div class="play-big">▶</div></div>
        </a>
        <div class="video-info">
          <div class="video-stag ${v.type==='maths'?'maths':''}">${v.type==='phys'?'⚛ Physique-Chimie':'📐 Mathématiques'}</div>
          <div class="video-title">${v.titre}</div>
          <div class="video-author">👤 ${v.auteur}</div>
        </div>
      </div>`;
    }).join('');
  },

  /* ===== AI TUTOR ===== */
  askSug(btn) {
    document.getElementById('chat-input').value = btn.textContent;
    this.sendMsg();
  },

  async sendMsg() {
    const input = document.getElementById('chat-input');
    const msg = input.value.trim();
    if (!msg) return;
    input.value = ''; input.style.height = 'auto';
    this._appendMsg('user', msg);
    chatHist.push({ role:'user', content:msg });
    document.getElementById('send-btn').disabled = true;
    const tid = 'typing-'+Date.now();
    const msgs = document.getElementById('chat-messages');
    msgs.innerHTML += `<div class="msg ai" id="${tid}"><div class="msg-avatar">⚛</div><div class="msg-bubble"><div class="typing-indicator"><span></span><span></span><span></span></div></div></div>`;
    msgs.scrollTop = msgs.scrollHeight;

    const sys = `Tu es PhysiQ, tuteur IA expert en Sciences Physiques et Mathématiques Terminale D, programme officiel MENA Burkina Faso.

Programme Physique (19 ch.) : Cinématique · Newton · Travail-Énergie · Gravitation · Particule dans E · Particule dans B (Lorentz, cyclotron) · Oscillations mécaniques · Condensateur (RC, τ=RC) · Bobine (RL, τ=L/R) · Oscillations RLC (résonance, ω₀=1/√LC) · Noyau atomique (El=Δm·c²) · Radioactivité (α β γ, N=N₀e^(−λt), t½=ln2/λ) · Réactions nucléaires · pH/Ke=10⁻¹⁴ · Couples Ka/pKa · Dosages acide-base · Alcools · Aldéhydes/Cétones · Estérification/Saponification.

Programme Mathématiques (8 ch.) : Limites et continuité (TVI) · Dérivées et applications · Intégrales (IPP) · Équations différentielles (y′+ay=b) · Suites numériques · Nombres complexes · Probabilités (loi binomiale B(n,p)) · Géométrie dans l'espace.

Contexte : lycéens Terminale D au Burkina Faso préparant le BAC-D. Utilise g=10 m/s² par défaut. Réponds en français clair et pédagogique. Formules sans LaTeX.`;

    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model:'claude-sonnet-4-20250514', max_tokens:1000, system:sys, messages:chatHist })
      });
      const data = await res.json();
      const reply = data.content?.[0]?.text || "Désolé, je n'ai pas pu répondre.";
      document.getElementById(tid)?.remove();
      this._appendMsg('ai', reply);
      chatHist.push({ role:'assistant', content:reply });
    } catch(e) {
      document.getElementById(tid)?.remove();
      this._appendMsg('ai', '❌ Erreur de connexion. Vérifiez votre connexion internet.');
    }
    document.getElementById('send-btn').disabled = false;
    msgs.scrollTop = msgs.scrollHeight;
  },

  _appendMsg(role, text) {
    const msgs = document.getElementById('chat-messages');
    const av = role==='ai' ? '⚛' : '👤';
    const ps = text.split('\n').filter(l=>l.trim()).map(l=>`<p>${l}</p>`).join('');
    msgs.innerHTML += `<div class="msg ${role}"><div class="msg-avatar">${av}</div><div class="msg-bubble">${ps}</div></div>`;
    msgs.scrollTop = msgs.scrollHeight;
  },

  /* ===== ADMIN : triple-clic logo + PIN 761278 ===== */
  handleLogoClick() {
    logoClicks++;
    clearTimeout(logoTimer);
    if (logoClicks >= 3) { logoClicks = 0; this._openAdmin(); return; }
    logoTimer = setTimeout(() => { logoClicks = 0; }, 600);
  },

  _openAdmin() {
    document.getElementById('admin-pin-wrap').style.display = 'flex';
    document.getElementById('admin-content').style.display = 'none';
    document.getElementById('pin-input').value = '';
    document.getElementById('pin-error').style.display = 'none';
    document.getElementById('admin-overlay').style.display = 'flex';
  },

  closeAdmin() {
    document.getElementById('admin-overlay').style.display = 'none';
  },

  checkPin() {
    const pin = document.getElementById('pin-input').value;
    if (pin === '761278') {
      document.getElementById('admin-pin-wrap').style.display = 'none';
      document.getElementById('admin-content').style.display = 'flex';
      this.adminTab('users');
    } else {
      document.getElementById('pin-error').style.display = 'block';
      document.getElementById('pin-input').value = '';
    }
  },

  adminTab(t) {
    ['users','abonnements','videos','sujets','whatsapp'].forEach(id =>
      document.getElementById('atab-'+id).classList.toggle('active', id===t)
    );
    this._renderAdminTab(t);
  },

  async _renderAdminTab(t) {
    const body = document.getElementById('admin-body');

    if (t === 'users') {
      const users = await ST.listAll();
      body.innerHTML = `<div class="admin-section">
        <h3>👥 Utilisateurs inscrits (${users.length})</h3>
        <table class="admin-table">
          <thead><tr><th>Prénom Nom</th><th>Établissement</th><th>WhatsApp</th><th>Inscription</th><th>Statut</th></tr></thead>
          <tbody>${users.map(u=>`<tr>
            <td>${u.prenom} ${u.nom}</td>
            <td>${u.etablissement}</td>
            <td>${u.whatsapp}</td>
            <td>${new Date(u.inscrit).toLocaleDateString('fr-FR')}</td>
            <td><span class="status-badge ${u.suspended?'suspended':'active'}">${u.suspended?'Suspendu':'Actif'}</span></td>
          </tr>`).join('')}</tbody>
        </table>
      </div>`;
    }

    else if (t === 'abonnements') {
      const users = await ST.listAll();
      body.innerHTML = `<div class="admin-section">
        <h3>💳 Gestion des abonnements</h3>
        <table class="admin-table">
          <thead><tr><th>Nom</th><th>Établissement</th><th>WhatsApp</th><th>Statut</th><th>Action</th></tr></thead>
          <tbody>${users.map(u=>`<tr>
            <td>${u.prenom} ${u.nom}</td>
            <td>${u.etablissement}</td>
            <td>${u.whatsapp}</td>
            <td><span class="status-badge ${u.suspended?'suspended':'active'}">${u.suspended?'Suspendu':'Actif'}</span></td>
            <td><button class="btn btn-sm ${u.suspended?'btn-success':'btn-danger'}" onclick="APP._toggleAbo('${u.whatsapp}',${u.suspended})">
              ${u.suspended ? '✅ Activer' : '🚫 Suspendre'}
            </button></td>
          </tr>`).join('')}</tbody>
        </table>
      </div>`;
    }

    else if (t === 'videos') {
      body.innerHTML = `<div class="admin-section">
        <h3>🎬 Ajouter une vidéo YouTube (style Chaambane Mohamed Soibaha)</h3>
        <div class="admin-form">
          <div class="admin-form-row">
            <div class="admin-field"><label>Titre de la vidéo</label><input type="text" id="av-titre" placeholder="Ex: Correction BAC-D 2024 — Radioactivité"></div>
            <div class="admin-field"><label>Auteur / Propriétaire</label><input type="text" id="av-auteur" value="Chaambane Mohamed Soibaha"></div>
          </div>
          <div class="admin-form-row">
            <div class="admin-field"><label>Lien YouTube</label><input type="url" id="av-url" placeholder="https://www.youtube.com/watch?v=..."></div>
            <div class="admin-field"><label>Matière</label><select id="av-type"><option value="phys">⚛ Physique-Chimie</option><option value="maths">📐 Mathématiques</option></select></div>
          </div>
          <button class="btn btn-primary" onclick="APP._addVideo()">➕ Ajouter la vidéo</button>
        </div>
        <h3 style="margin-top:18px">📋 Vidéos actuelles (${adminVideos.length})</h3>
        <table class="admin-table">
          <thead><tr><th>Titre</th><th>Auteur</th><th>Matière</th><th>Lien</th><th>✕</th></tr></thead>
          <tbody>${adminVideos.map((v,i)=>`<tr>
            <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${v.titre}</td>
            <td style="font-size:.73rem">${v.auteur}</td>
            <td>${v.type==='phys'?'⚛':'📐'}</td>
            <td>${v.url?`<a href="${v.url}" target="_blank" style="color:var(--accent);font-size:.73rem">🔗 Voir</a>`:'<span style="color:var(--muted);font-size:.72rem">Vide</span>'}</td>
            <td><button class="btn btn-sm btn-danger" onclick="APP._removeVideo(${i})">✕</button></td>
          </tr>`).join('')}</tbody>
        </table>
      </div>`;
    }

    else if (t === 'sujets') {
      body.innerHTML = `<div class="admin-section">
        <h3>📄 Ajouter un sujet BAC corrigé</h3>
        <div class="admin-form">
          <div class="admin-form-row">
            <div class="admin-field"><label>Titre du sujet</label><input type="text" id="as-titre" placeholder="BAC-D XXXX — Physique-Chimie"></div>
            <div class="admin-field"><label>Année</label><input type="text" id="as-annee" placeholder="2025"></div>
          </div>
          <div class="admin-form-row">
            <div class="admin-field"><label>Matière</label><select id="as-type"><option value="phys">⚛ Physique-Chimie</option><option value="maths">📐 Mathématiques</option></select></div>
            <div class="admin-field"><label>Lien PDF (optionnel)</label><input type="url" id="as-pdf" placeholder="https://..."></div>
          </div>
          <div class="admin-field"><label>Description courte</label><input type="text" id="as-desc" placeholder="Thèmes principaux du sujet"></div>
          <div class="admin-field"><label>Résumé corrigé (une étape par ligne, ex: Partie 1 — ...)</label><textarea id="as-corrige" placeholder="Partie 1 — Mécanique : ...&#10;Partie 2 — Nucléaire : ...&#10;Partie 3 — Chimie : ..."></textarea></div>
          <button class="btn btn-primary" onclick="APP._addSujet()">➕ Ajouter le sujet</button>
        </div>
        <h3 style="margin-top:18px">📚 Sujets actuels (${adminSujets.length})</h3>
        <table class="admin-table">
          <thead><tr><th>Titre</th><th>Année</th><th>Matière</th><th>✕</th></tr></thead>
          <tbody>${adminSujets.map((s,i)=>`<tr>
            <td style="max-width:220px;overflow:hidden;text-overflow:ellipsis">${s.titre}</td>
            <td>${s.annee}</td>
            <td>${s.type==='phys'?'⚛':'📐'}</td>
            <td><button class="btn btn-sm btn-danger" onclick="APP._removeSujet(${i})">✕</button></td>
          </tr>`).join('')}</tbody>
        </table>
      </div>`;
    }

    else if (t === 'whatsapp') {
      const users = await ST.listAll();
      const suspended = users.filter(u => u.suspended);
      const waMsg = encodeURIComponent(
        `Cher(e) élève,\n\nNous vous informons que votre accès à *PhysiQ BF* (Terminale D · MENA Burkina Faso) a été temporairement suspendu.\n\nPour continuer à utiliser ce service de préparation au BAC-D, veuillez contacter l'administrateur :\n\n📞 *78 54 83 17*\n📞 *76 12 78 09*\n\n— _Équipe PhysiQ BF_`
      );
      body.innerHTML = `<div class="admin-section">
        <h3>💬 Message WhatsApp — Suspension d'abonnement</h3>
        <div class="wa-template">
          <strong>Modèle du message envoyé :</strong><br><br>
          Cher(e) élève,<br><br>
          Nous vous informons que votre accès à <strong>PhysiQ BF</strong> (Terminale D · MENA) a été temporairement suspendu.<br><br>
          Pour continuer à utiliser ce service de préparation au BAC-D, veuillez contacter l'administrateur :<br>
          📞 <strong>78 54 83 17</strong><br>
          📞 <strong>76 12 78 09</strong><br><br>
          — <em>Équipe PhysiQ BF</em>
        </div>
        <h3 style="margin-top:16px">📋 Élèves suspendus (${suspended.length})</h3>
        ${suspended.length ? suspended.map(u=>`
          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px;background:var(--card);border:1px solid var(--border);border-radius:8px;margin-bottom:7px;flex-wrap:wrap;gap:8px">
            <div>
              <div style="font-size:.82rem;font-weight:700">${u.prenom} ${u.nom}</div>
              <div style="font-size:.73rem;color:var(--muted)">${u.etablissement} · ${u.whatsapp}</div>
            </div>
            <a class="wa-send-btn" href="https://wa.me/226${u.whatsapp}?text=${waMsg}" target="_blank">💬 Contacter</a>
          </div>`).join('') : '<p style="color:var(--muted);font-size:.82rem;padding:10px 0">Aucun élève suspendu actuellement.</p>'}
        <h3 style="margin-top:18px">📢 Contacts administrateur</h3>
        <div style="display:flex;gap:9px;flex-wrap:wrap">
          <a class="wa-send-btn" href="https://wa.me/22678548317" target="_blank">💬 78 54 83 17</a>
          <a class="wa-send-btn" href="https://wa.me/22676127809" target="_blank">💬 76 12 78 09</a>
        </div>
      </div>`;
    }
  },

  async _toggleAbo(wa, wasSuspended) {
    await ST.update(wa, { suspended: !wasSuspended });
    this._renderAdminTab('abonnements');
  },

  _addVideo() {
    const titre = document.getElementById('av-titre').value.trim();
    const auteur = document.getElementById('av-auteur').value.trim();
    const url = document.getElementById('av-url').value.trim();
    const type = document.getElementById('av-type').value;
    if (!titre) { alert('Le titre est obligatoire.'); return; }
    adminVideos.push({ id:'v'+Date.now(), type, titre, auteur:auteur||'Auteur inconnu', url, thumb:'' });
    this._renderAdminTab('videos');
  },

  _removeVideo(i) {
    if (confirm('Supprimer cette vidéo ?')) adminVideos.splice(i,1);
    this._renderAdminTab('videos');
  },

  _addSujet() {
    const titre = document.getElementById('as-titre').value.trim();
    const annee = document.getElementById('as-annee').value.trim();
    const type = document.getElementById('as-type').value;
    const pdf = document.getElementById('as-pdf').value.trim();
    const desc = document.getElementById('as-desc').value.trim();
    const raw = document.getElementById('as-corrige').value.trim();
    if (!titre||!annee) { alert('Le titre et l\'année sont obligatoires.'); return; }
    const corrige = raw.split('\n').filter(l=>l.trim());
    adminSujets.unshift({
      id:'s'+Date.now(), type, titre, annee,
      desc: desc||'Sujet BAC-D Burkina Faso',
      pdf: pdf||'#',
      corrige: corrige.length ? corrige : ['Corrigé non disponible — veuillez remplir le champ résumé.']
    });
    this._renderAdminTab('sujets');
  },

  _removeSujet(i) {
    if (confirm('Supprimer ce sujet ?')) adminSujets.splice(i,1);
    this._renderAdminTab('sujets');
  }
};

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('main-app').style.display = 'none';
  document.getElementById('suspended-screen').style.display = 'none';

  /* Afficher un indicateur de chargement pendant l'init Firebase */
  const authCard = document.querySelector('.auth-card');
  const loadingEl = document.createElement('div');
  loadingEl.id = 'fb-loading';
  loadingEl.style.cssText = 'text-align:center;padding:20px;font-size:.85rem;color:var(--muted)';
  loadingEl.innerHTML = '<div style="font-size:1.5rem;margin-bottom:8px">⚛</div>Connexion en cours...';
  if (authCard) authCard.prepend(loadingEl);

  try {
    await initFirebase();
    loadingEl.remove();
    console.log('[PhysiQ] Pret');
  } catch(e) {
    loadingEl.innerHTML = '<span style="color:var(--danger)">❌ Erreur de connexion Firebase.<br>Verifie ta connexion internet.</span>';
    console.error('[Firebase] Init failed:', e);
  }
});
