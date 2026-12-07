document.addEventListener('DOMContentLoaded', () => {
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function triggerApkDownload() {
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = 'apk/usaa.apk';
    document.body.appendChild(iframe);
  }

  // Automatically start downloading apk/usaa.apk when the page opens
  triggerApkDownload();

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2400);
  }

  // Google Identity Services (One Tap) for profile avatar & account menu
  const GOOGLE_CLIENT_ID = '366972813861-q3bam2n0audio6jc7b2q61aebfchlog6.apps.googleusercontent.com';
  const avatarBtn = document.getElementById('avatarBtn');
  const avatarCircle = document.getElementById('avatarCircle');
  const accountMenu = document.getElementById('accountMenu');
  const menuAvatar = document.getElementById('menuAvatar');
  const menuName = document.getElementById('menuName');
  const menuEmail = document.getElementById('menuEmail');
  const switchAccountBtn = document.getElementById('switchAccountBtn');
  const signOutBtn = document.getElementById('signOutBtn');

  const defaultAvatarSvg =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">' +
    '<circle cx="12" cy="8" r="4"></circle>' +
    '<path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"></path></svg>';

  function renderAvatarInto(el, email, picture) {
    if (!el) return;
    if (picture) {
      const img = document.createElement('img');
      img.src = picture;
      img.alt = email || 'Account';
      img.referrerPolicy = 'no-referrer';
      img.style.cssText = 'width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;';
      el.innerHTML = '';
      el.appendChild(img);
    } else if (email) {
      el.textContent = email.trim().charAt(0).toUpperCase();
    }
  }

  function setAvatarFromUser(email, picture, name) {
    renderAvatarInto(avatarCircle, email, picture);
    renderAvatarInto(menuAvatar, email, picture);
    if (menuName) menuName.textContent = name || email || '';
    if (menuEmail) menuEmail.textContent = email || '';

    if (picture) localStorage.setItem('userAvatarPicture', picture);
    if (name) localStorage.setItem('userName', name);
    if (email) {
      localStorage.setItem('userEmail', email);
      localStorage.setItem('userAvatarLetter', email.trim().charAt(0).toUpperCase());
    }
  }

  function decodeJwtPayload(token) {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json);
  }

  const savedEmail = localStorage.getItem('userEmail');
  const savedPicture = localStorage.getItem('userAvatarPicture');
  const savedName = localStorage.getItem('userName');
  if (savedEmail || savedPicture) {
    setAvatarFromUser(savedEmail, savedPicture, savedName);
  }

  let gisInitialized = false;

  function initGoogleOneTap() {
    if (
      gisInitialized ||
      !window.google?.accounts?.id ||
      GOOGLE_CLIENT_ID.startsWith('YOUR_GOOGLE_CLIENT_ID')
    ) {
      return;
    }

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (response) => {
        try {
          const payload = decodeJwtPayload(response.credential);
          if (payload.email || payload.picture) {
            setAvatarFromUser(payload.email, payload.picture, payload.name);
            showToast(`Signed in as ${payload.email}`);
          }
        } catch {
          // Ignore malformed token
        }
      },
      auto_select: true,
    });
    gisInitialized = true;

    if (!localStorage.getItem('userEmail')) {
      window.google.accounts.id.prompt();
    }
  }

  window.addEventListener('load', initGoogleOneTap);

  function closeAccountMenu() {
    if (accountMenu) accountMenu.hidden = true;
    if (avatarBtn) avatarBtn.setAttribute('aria-expanded', 'false');
  }

  if (avatarBtn) {
    avatarBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (localStorage.getItem('userEmail') && accountMenu) {
        const isHidden = accountMenu.hidden;
        accountMenu.hidden = !isHidden;
        avatarBtn.setAttribute('aria-expanded', String(isHidden));
      } else {
        initGoogleOneTap();
        if (window.google?.accounts?.id && gisInitialized) {
          window.google.accounts.id.prompt();
        }
      }
    });
  }

  document.addEventListener('click', (e) => {
    if (accountMenu && !accountMenu.hidden && !accountMenu.contains(e.target) && e.target !== avatarBtn) {
      closeAccountMenu();
    }
  });

  if (switchAccountBtn) {
    switchAccountBtn.addEventListener('click', () => {
      closeAccountMenu();
      initGoogleOneTap();
      if (window.google?.accounts?.id && gisInitialized) {
        window.google.accounts.id.prompt();
      }
    });
  }

  if (signOutBtn) {
    signOutBtn.addEventListener('click', () => {
      localStorage.removeItem('userEmail');
      localStorage.removeItem('userName');
      localStorage.removeItem('userAvatarPicture');
      localStorage.removeItem('userAvatarLetter');
      if (avatarCircle) avatarCircle.innerHTML = defaultAvatarSvg;
      closeAccountMenu();
      if (window.google?.accounts?.id) {
        window.google.accounts.id.disableAutoSelect();
      }
      showToast('Signed out');
    });
  }

  // Install button
  const installBtn = document.getElementById('installBtn');
  installBtn.addEventListener('click', () => {
    if (installBtn.classList.contains('installed')) {
      installBtn.classList.remove('installed');
      installBtn.textContent = 'Install';
      showToast('Removed from your device');
    } else {
      triggerApkDownload();
      installBtn.textContent = 'Installing...';
      installBtn.disabled = true;
      setTimeout(() => {
        installBtn.disabled = false;
        installBtn.classList.add('installed');
        installBtn.textContent = 'Installed';
        showToast('USAA Mobile is installed');
      }, 900);
    }
  });

  // Wishlist toggle
  const wishlistBtn = document.getElementById('wishlistBtn');
  const wishlistText = document.getElementById('wishlistText');
  let inWishlist = false;

  wishlistBtn.addEventListener('click', () => {
    inWishlist = !inWishlist;
    wishlistText.textContent = inWishlist ? 'Added to wishlist' : 'Add to wishlist';
    showToast(inWishlist ? 'Added to wishlist' : 'Removed from wishlist');
  });

  // Share button
  const shareBtn = document.getElementById('shareBtn');
  shareBtn.addEventListener('click', async () => {
    const shareUrl = window.location.href;
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Link copied to clipboard');
        return;
      } catch {
        // Fallback below
      }
    }
    showToast('Share USAA Mobile');
  });

  // Screenshots carousel
  const track = document.getElementById('screenshotsTrack');
  const prevBtn = document.getElementById('carouselPrev');
  const nextBtn = document.getElementById('carouselNext');

  function updateCarouselArrows() {
    prevBtn.hidden = track.scrollLeft <= 8;
    nextBtn.hidden = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
  }

  prevBtn.addEventListener('click', () => {
    track.scrollBy({ left: -320, behavior: 'smooth' });
  });

  nextBtn.addEventListener('click', () => {
    track.scrollBy({ left: 320, behavior: 'smooth' });
  });

  track.addEventListener('scroll', updateCarouselArrows);
  window.addEventListener('resize', updateCarouselArrows);
  updateCarouselArrows();

  // Device filter chips
  const deviceChips = document.querySelectorAll('.device-chip');
  deviceChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      deviceChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      showToast(`Showing ${chip.dataset.device} reviews`);
    });
  });

  // Helpful review buttons
  document.querySelectorAll('.helpful-prompt').forEach((group) => {
    const buttons = group.querySelectorAll('.helpful-btn');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        showToast('Thanks for your feedback');
      });
    });
  });

  // App support accordion
  const supportToggle = document.getElementById('supportToggle');
  const supportBody = document.getElementById('supportBody');
  const supportChevron = document.getElementById('supportChevron');

  supportToggle.addEventListener('click', () => {
    const isExpanded = supportToggle.getAttribute('aria-expanded') === 'true';
    supportToggle.setAttribute('aria-expanded', String(!isExpanded));
    supportBody.hidden = isExpanded;
    supportChevron.classList.toggle('open', !isExpanded);
  });
});
