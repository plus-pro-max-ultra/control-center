const store = (window.__fs = window.__fs || {});
const listeners = [];
const path = (...p)=>p.join('/');
export const initializeApp = () => ({});
export const indexedDBLocalPersistence = {}, browserLocalPersistence = {};
export const initializeAuth = () => ({});
export const onAuthStateChanged = (a, cb) => setTimeout(()=>cb({uid:'u1', email:'test@example.com'}),0);
export const signInWithEmailAndPassword = async()=>({}); export const signOut = async()=>{};
export const persistentLocalCache = ()=>({}); export const persistentMultipleTabManager = ()=>({});
export const initializeFirestore = () => ({}); export const getFirestore = () => ({});
export const collection = (db,...p)=>({kind:'col',path:path(...p)});
export const doc = (db,...p)=>({kind:'doc',path:path(...p)});
const notify = ()=>listeners.forEach(f=>f());
const snapOf = t => {
  if (t.kind==='doc') { const d=store[t.path]; return {exists:()=>d!==undefined,data:()=>d,metadata:{fromCache:false,hasPendingWrites:false}}; }
  const docs = Object.keys(store).filter(k=>k.startsWith(t.path+'/') && !k.slice(t.path.length+1).includes('/')).map(k=>({id:k.split('/').pop(),data:()=>store[k]}));
  return {docs,metadata:{fromCache:false,hasPendingWrites:false}};
};
export const onSnapshot = (t, a, b) => { const cb = typeof a==='function'?a:b; const f=()=>cb(snapOf(t)); listeners.push(f); setTimeout(f,0); return ()=>{}; };
export const setDoc = async (r,d)=>{ store[r.path]=JSON.parse(JSON.stringify(d)); notify(); };
export const updateDoc = async (r,d)=>{ store[r.path]={...store[r.path],...d}; notify(); };
export const deleteDoc = async r=>{ delete store[r.path]; notify(); };
export const writeBatch = ()=>{ const ops=[]; return {set:(r,d)=>ops.push(()=>setDoc(r,d)),update:(r,d)=>ops.push(()=>updateDoc(r,d)),delete:r=>ops.push(()=>deleteDoc(r)),commit:async()=>{for(const o of ops)await o();}}; };
