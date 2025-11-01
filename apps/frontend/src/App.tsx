import { useEffect, useState } from "react";
type Task = { id:number; title:string; done:boolean };
const API = import.meta.env.VITE_API_BASE || "/api";

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  useEffect(()=>{ fetch(`${API}/tasks`).then(r=>r.json()).then(setTasks); },[]);
  const add = async() => {
    const r = await fetch(`${API}/tasks`, {method:"POST", headers:{ "Content-Type":"application/json"}, body: JSON.stringify({title})});
    setTasks(t=>[...(t||[]), await r.json()]); setTitle("");
  };
  const toggle = async(id:number, done:boolean) => {
    const r = await fetch(`${API}/tasks/${id}`, {method:"PATCH", headers:{ "Content-Type":"application/json"}, body: JSON.stringify({done: !done})});
    const u = await r.json(); setTasks(ts=>ts.map(t=>t.id===id?u:t));
  };
  return (
    <main style={{maxWidth:720,margin:"40px auto",fontFamily:"system-ui"}}>
      <h1>Tasks</h1>
      <div>
        <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="新增任務" />
        <button onClick={add}>新增</button>
      </div>
      <ul>
        {tasks.map(t=>(
          <li key={t.id}>
            <label>
              <input type="checkbox" checked={t.done} onChange={()=>toggle(t.id,t.done)} />
              {t.title}
            </label>
          </li>
        ))}
      </ul>
    </main>
  );
}
