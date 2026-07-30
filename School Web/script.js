const navToggle = document.querySelector('.nav-toggle');
const siteNav = document.querySelector('.site-nav');

if (navToggle && siteNav) {
  navToggle.addEventListener('click', () => {
    siteNav.classList.toggle('open');
  });
}

const cards = Array.from(document.querySelectorAll('.program-card'));
const prevBtn = document.querySelector('.carousel-btn.prev');
const nextBtn = document.querySelector('.carousel-btn.next');
let activeIndex = 0;

function updateCarousel() {
  cards.forEach((card, index) => {
    card.classList.toggle('active', index === activeIndex);
    card.style.display = index === activeIndex ? 'block' : 'none';
  });
}

if (cards.length) {
  updateCarousel();

  prevBtn?.addEventListener('click', () => {
    activeIndex = (activeIndex - 1 + cards.length) % cards.length;
    updateCarousel();
  });

  nextBtn?.addEventListener('click', () => {
    activeIndex = (activeIndex + 1) % cards.length;
    updateCarousel();
  });
}

document.querySelector('.admission-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;

  const formData = new FormData(form);
  const payload = {
    firstName: formData.get('firstName'),
    lastName: formData.get('lastName'),
    mobile: formData.get('mobile'),
    email: formData.get('email'),
    program: formData.get('program'),
    privacyAccepted: formData.get('privacyAccepted') === 'on',
  };

  if (String(formData.get('captcha') || '').trim() !== '17') {
    alert('Please enter the correct captcha answer.');
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = 'Submitting...';

  try {
    const response = await fetch('/api/admissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    if (!response.ok || !result.ok) {
      throw new Error(result.errors?.join('\n') || result.error || 'Unable to submit enquiry.');
    }

    alert('Thank you! Your admission enquiry has been received.');
    form.reset();
  } catch (error) {
    alert(error.message || 'Unable to submit enquiry. Please try again.');
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = 'Submit';
  }
});

// Leader carousel (middle slideshow)
(() => {
  const slides = Array.from(document.querySelectorAll('.leader-carousel .slide'));
  if (!slides.length) return;
  let idx = 0;
  const show = (i) => {
    slides.forEach((s, j) => s.classList.toggle('active', j === i));
  };
  show(idx);
  setInterval(() => {
    idx = (idx + 1) % slides.length;
    show(idx);
  }, 3000);
})();
