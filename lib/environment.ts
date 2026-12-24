/** Server-side environment boundary. No secrets are returned to clients. */
type Env=Record<string,string|undefined>;
// The dedicated test-source archive sets this to true; shared source stays live-compatible.
export const TEST_ONLY_DEPLOYMENT:boolean=false;
export function isTestMode(env:Env=process.env){
 const mode=env.APP_MODE?.trim();
 if(TEST_ONLY_DEPLOYMENT&&mode!=="test")throw new Error("Dit is de afzonderlijke testversie. APP_MODE=test is verplicht.");
 if(mode==="test")return true;
 if(mode&&mode!=="live")throw new Error("APP_MODE moet live of test zijn.");
 if(env.TEST_SUPABASE_PROJECT_REF||env.TEST_EMAIL_TO)throw new Error("Testvariabelen vereisen APP_MODE=test.");
 return false;
}
const REF=/^[a-z0-9]{20}$/;
function fail(message:string):never{throw new Error("TESTOMGEVING: "+message);}
function url(raw:string|undefined,label:string){
 try{return new URL(raw||"");}catch{return fail(label+" ontbreekt of is ongeldig.");}
}
export function supabaseDatabaseRef(raw:string|undefined){
 const u=url(raw,"Database-URL");
 if(u.protocol!=="postgresql:"&&u.protocol!=="postgres:")fail("Gebruik een PostgreSQL-URL.");
 const direct=/^db\.([a-z0-9]{20})\.supabase\.co$/.exec(u.hostname);
 if(direct)return direct[1];
 if(/^[a-z0-9-]+\.pooler\.supabase\.com$/.test(u.hostname)){
  const ref=/^postgres\.([a-z0-9]{20})$/.exec(decodeURIComponent(u.username));
  if(ref)return ref[1];
 }
 return fail("Database-URL moet de directe of gedeelde Supabase-pooler van het testproject gebruiken.");
}
function origin(raw:string|undefined,label:string){
 const u=url(raw,label);
 if(u.username||u.password||u.pathname!=="/"||u.search||u.hash||
   (u.protocol!=="https:"&&!(u.protocol==="http:"&&["localhost","127.0.0.1"].includes(u.hostname))))fail(label+" moet een HTTPS-origin of lokale test-URL zijn.");
 return u;
}
export function assertTestIsolation(env:Env=process.env){
 if(!isTestMode(env))return;
 const test=env.TEST_SUPABASE_PROJECT_REF?.trim()||"",live=env.PRODUCTION_SUPABASE_PROJECT_REF?.trim()||"";
 if(!REF.test(test)||!REF.test(live)||test===live)fail("Vul twee verschillende geldige Supabase-projectreferenties in (test en productie).");
 for(const key of ["DATABASE_URL","DIRECT_URL"]){
  if(supabaseDatabaseRef(env[key])!==test)fail(key+" verwijst niet naar het afzonderlijke testproject.");
  const u=url(env[key],key);
  // Disallow a connection string that overrides the host or credentials through options.
  for(const name of ["host","hostaddr","user","dbname","options","service"])if(u.searchParams.has(name))fail(key+" bevat een verboden verbindingsoptie.");
  if(key==="DIRECT_URL"&&u.port==="6543")fail("DIRECT_URL vereist een directe verbinding of session pooler (5432).");
 }
 const storage=url(env.SUPABASE_URL,"SUPABASE_URL");
 if(storage.origin!=="https://"+test+".supabase.co"||storage.pathname!=="/"||storage.search||storage.hash||storage.username||storage.password)fail("SUPABASE_URL verwijst niet naar het testproject.");
 const testSite=origin(env.APP_URL,"APP_URL"),liveSite=origin(env.PRODUCTION_APP_URL,"PRODUCTION_APP_URL");
 if(testSite.hostname.replace(/^www\./,"")===liveSite.hostname.replace(/^www\./,""))fail("APP_URL mag niet de productiewebshop zijn.");
 if(env.NEXT_PUBLIC_APP_URL&&origin(env.NEXT_PUBLIC_APP_URL,"NEXT_PUBLIC_APP_URL").origin!==testSite.origin)fail("NEXT_PUBLIC_APP_URL moet overeenkomen met de test-APP_URL.");
 if(!/^test_[A-Za-z0-9]+$/.test(env.MOLLIE_API_KEY?.trim()||""))fail("MOLLIE_API_KEY moet een Mollie test_ sleutel zijn (nooit live_).");
 if(!env.AUTH_SECRET||env.AUTH_SECRET.length<32||!env.GIFT_CARD_SECRET||env.GIFT_CARD_SECRET.length<32)fail("Gebruik afzonderlijke willekeurige AUTH_SECRET en GIFT_CARD_SECRET van minstens 32 tekens.");
 if(env.TEST_EMAIL_TO&&!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(env.TEST_EMAIL_TO.trim()))fail("TEST_EMAIL_TO moet één geldig testadres zijn.");
}
export function testMailAddress(env:Env=process.env){
 return isTestMode(env)?env.TEST_EMAIL_TO?.trim()||null:null;
}
