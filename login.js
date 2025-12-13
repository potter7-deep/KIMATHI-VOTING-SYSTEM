const container = document.getElementById('container');
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const toggleTitle = document.getElementById('toggleTitle');
    const toggleText = document.getElementById('toggleText');

    function toggleForm(){
      // determine new state (true => signup active)
      const nowSignup = !container.classList.contains('signup-active');

      // set container class first to start CSS transitions
      container.classList.toggle('signup-active', nowSignup);

      // show/hide forms in sync with animation (small delay for smoothness)
      if(nowSignup){
        // reveal signup after a short delay so the movement is visible
        setTimeout(()=>{
          loginForm.classList.add('hidden');
          signupForm.classList.remove('hidden');
        }, 60);
        toggleTitle.textContent = 'Hello, Friend!';
        toggleText.textContent = 'Enter your details to start your journey';
        setTimeout(()=> document.getElementById('regno').focus(), 260);
        document.getElementById('toggleBtn').textContent = 'Sign In';
      } else {
        setTimeout(()=>{
          signupForm.classList.add('hidden');
          loginForm.classList.remove('hidden');
        }, 60);
        toggleTitle.textContent = 'Welcome Back!';
        toggleText.textContent = 'Log in with your Registration Number';
        setTimeout(()=> document.getElementById('login-reg').focus(), 260);
        document.getElementById('toggleBtn').textContent = 'Sign Up';
      }
    }

    function toggleDarkMode(btn){
      const isDark = document.body.classList.toggle('dark-mode');
      document.body.classList.toggle('light-mode', !isDark);
      if(btn) btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    }

    let loginLoader;
    async function handleLogin(e){
      e.preventDefault();
      const loginError = document.getElementById('loginError');
      if(loginError) { loginError.style.display = 'none'; loginError.textContent = ''; }
      const regno = document.getElementById('login-reg').value.trim();
      const password = document.getElementById('login-password').value;
      if(!regno || !password){ if(loginError){ loginError.style.display = 'block'; loginError.textContent = 'Please provide registration number and password.'; } return; }
      if(loginLoader){ loginLoader.classList.remove('hidden'); loginLoader.setAttribute('aria-hidden', 'false'); }
      try{
        const resp = await fetch('/api/login.php', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ regno, password })
        });
        const json = await resp.json();
        if(resp.ok && json.ok){
          // keep the demo user in session for the dashboard UI
          try{ sessionStorage.setItem('dkut_voter', JSON.stringify({ id: 'v_' + regno, name: json.user.fullname || json.user.regno, reg: json.user.regno })); }catch(_){}
          // redirect to dashboard after small delay to show loader
          setTimeout(()=>{ window.location.href = 'dashboard.html'; }, 300);
        } else {
          if(loginLoader){ loginLoader.classList.add('hidden'); loginLoader.setAttribute('aria-hidden', 'true'); }
          const error = (json && json.error) ? json.error : 'Login failed. Please try again.';
          if(loginError){ loginError.style.display = 'block'; loginError.textContent = error; }
        }
      }catch(err){
        if(loginLoader){ loginLoader.classList.add('hidden'); loginLoader.setAttribute('aria-hidden', 'true'); }
        if(loginError){ loginError.style.display = 'block'; loginError.textContent = 'Network error. Is the backend running?'; }
      }
    }
    async function handleSignup(e){
      e.preventDefault();
      const signupError = document.getElementById('signupError');
      if(signupError) { signupError.style.display = 'none'; signupError.textContent = ''; }
      const regno = document.getElementById('regno').value.trim();
      const fullname = document.getElementById('fullname').value.trim();
      const email = document.getElementById('email').value.trim();
      const course = document.getElementById('course').value;
        const password = document.getElementById('new-password').value;
        const year = document.getElementById('year').value;
      if(!regno || !password){ if(signupError){ signupError.style.display = 'block'; signupError.textContent = 'Provide registration number and password.'; } return; }
      if(loginLoader){ loginLoader.classList.remove('hidden'); loginLoader.setAttribute('aria-hidden', 'false'); }
      try{
        const resp = await fetch('/api/signup.php', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ regno, fullname, email, course, password })
        });
        const json = await resp.json();
        if(resp.ok && json.ok){
            try{ sessionStorage.setItem('dkut_voter', JSON.stringify({ id: 'v_' + regno, name: json.user.fullname || json.user.regno, reg: json.user.regno, year: json.user.year || '' })); }catch(_){}
          setTimeout(()=>{ window.location.href = 'dashboard.html'; }, 300);
        } else {
          if(loginLoader){ loginLoader.classList.add('hidden'); loginLoader.setAttribute('aria-hidden', 'true'); }
          const error = (json && json.error) ? json.error : 'Signup failed. Please try again.';
          if(signupError){ signupError.style.display = 'block'; signupError.textContent = error; }
        }
      }catch(err){
        if(loginLoader){ loginLoader.classList.add('hidden'); loginLoader.setAttribute('aria-hidden', 'true'); }
        if(signupError){ signupError.style.display = 'block'; signupError.textContent = 'Network error. Is the backend running?'; }
      }
    }

    // initial focus and cache elements
    window.addEventListener('load', ()=>{
      document.getElementById('login-reg').focus();
      loginLoader = document.getElementById('loginLoader');
    });

    // Navigation is handled in the submit handlers; no global 'open' function present.