'use strict';
const $=s=>document.querySelector(s);
const darkToggle=$('#darkToggle');
function theme(dark){document.body.classList.toggle('dark',dark);$('.toggle-icon').textContent=dark?'☀️':'🌙';localStorage.setItem('dk-theme',dark?'dark':'light');}
theme(localStorage.getItem('dk-theme')==='dark'||(!localStorage.getItem('dk-theme')&&matchMedia('(prefers-color-scheme: dark)').matches));
darkToggle.addEventListener('click',()=>theme(!document.body.classList.contains('dark')));
document.querySelectorAll('.toggle-password').forEach(btn=>btn.addEventListener('click',()=>{const inp=document.getElementById(btn.dataset.target);inp.type=inp.type==='password'?'text':'password';btn.setAttribute('aria-label',inp.type==='text'?'Hide password':'Show password');}));
const form=$('#loginForm')||$('#signupForm');
const notice=document.createElement('p');notice.setAttribute('role','status');notice.className='auth-notice';form.prepend(notice);
form.addEventListener('submit',async e=>{
 e.preventDefault();if(!form.reportValidity())return;
 const isSignup=form.id==='signupForm', data=Object.fromEntries(new FormData(form));
 if(isSignup&&data.password.length<8){notice.textContent='Use at least 8 characters for your password.';return;}
 if(isSignup&&data.password!==data.confirmPassword){notice.textContent='Passwords do not match.';return;}
 if(isSignup){delete data.confirmPassword;delete data.terms;}
 else data.remember=!!form.querySelector('[name=remember]').checked;
 const btn=form.querySelector('button[type=submit]'),old=btn.textContent;btn.disabled=true;btn.textContent='Please wait…';notice.textContent='';
 try{
  const res=await fetch(isSignup?'/api/signup':'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await res.json();if(!res.ok)throw Error(result.error||'Unable to continue.');
  location.replace('dashboard.html');
 }catch(err){notice.textContent=err.message;btn.disabled=false;btn.textContent=old;}
});
