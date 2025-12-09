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
        toggleText.textContent = 'Log in with your personal info';
        setTimeout(()=> document.getElementById('login-username').focus(), 260);
        document.getElementById('toggleBtn').textContent = 'Sign Up';
      }
    }

    function toggleDarkMode(btn){
      const isDark = document.body.classList.toggle('dark-mode');
      document.body.classList.toggle('light-mode', !isDark);
      if(btn) btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    }

    function handleLogin(e){
      e.preventDefault();
      alert('Login submitted');
    }
    function handleSignup(e){
      e.preventDefault();
      alert('Sign up submitted');
    }

    // initial focus
    window.addEventListener('load', ()=> document.getElementById('login-username').focus());