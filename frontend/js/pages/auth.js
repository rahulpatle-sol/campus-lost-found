import {api} from '../api.js';import {state,guard,toast} from '../ui.js';
export function home(root){
  root.innerHTML=`<div class="hero"><h1>🎒 Campus Lost & Found</h1><p class="mute">Smart College Help Desk — report, search and recover your belongings.</p>
  <p>${state.user?'<a class="btn" href="#/dashboard">Go to Dashboard</a>':'<a class="btn" href="#/register">Get Started</a> <a class="btn ghost" href="#/login">Login</a>'}</p></div>
  <div class="grid"><div class="card"><h3>1. Report</h3>Lost something or found something? Post it with a photo.</div>
  <div class="card"><h3>2. Auto-match</h3>The system compares category, place, date and description.</div>
  <div class="card"><h3>3. Claim & Chat</h3>Send a claim and chat with the Help Desk to prove ownership.</div>
  <div class="card"><h3>4. Return</h3>Help Desk verifies you and marks the item Returned.</div></div>`;
}
export function login(root){
  root.innerHTML=`<form class="card" id="f" style="max-width:400px;margin:auto"><h2>Login</h2>
  <label>Email</label><input name="email" type="email" required><label>Password</label><input name="password" type="password" required><br><br>
  <button>Login</button> <a href="#/register">Create account</a></form>`;
  root.querySelector('#f').onsubmit=guard(async e=>{
    state.user=await api('/auth/login',{method:'POST',body:Object.fromEntries(new FormData(e.target))});
    location.hash=state.user.role==='admin'?'#/admin':'#/dashboard'});
}
export function register(root){
  root.innerHTML=`<form class="card" id="f" style="max-width:400px;margin:auto"><h2>Student Registration</h2>
  <label>Full name</label><input name="name" required><label>Enrollment number</label><input name="enrollment" required>
  <label>College email</label><input name="email" type="email" required><label>Password (min 6)</label><input name="password" type="password" minlength="6" required><br><br>
  <button>Register</button> <a href="#/login">Already have an account?</a>
  <p class="mute">After registering, the Help Desk verifies your identity before you can submit claims.</p></form>`;
  root.querySelector('#f').onsubmit=guard(async e=>{
    state.user=await api('/auth/register',{method:'POST',body:Object.fromEntries(new FormData(e.target))});
    toast('Registered!');location.hash='#/dashboard'});
}
