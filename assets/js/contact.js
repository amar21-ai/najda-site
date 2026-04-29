// ================================================================
// CONTACT FORM — saves to Supabase + sends email via formsubmit.co
// ================================================================
async function submitContact(e) {
  e.preventDefault();
  const v = [
    validateField('c-name','cerr-name',v=>v.trim().length>=2),
    validateField('c-email','cerr-email',isEmail),
    validateField('c-subject','cerr-subject',v=>v!==''),
    validateField('c-msg','cerr-msg',v=>v.trim().length>=10),
  ];
  if (v.includes(false)) return;
  const btn=document.getElementById('contact-submit-btn');
  document.getElementById('contact-submit-text').style.display='none';
  document.getElementById('contact-submit-spinner').style.display='inline-block';
  btn.disabled=true;

  const name    = document.getElementById('c-name').value.trim();
  const email   = document.getElementById('c-email').value.trim();
  const subject = document.getElementById('c-subject').value;
  const message = document.getElementById('c-msg').value.trim();
  const user    = AUTH.getCurrentUser();

  try {
    await SB.post('contact_messages', {
      user_id: user?.id||null, name, email, subject, message,
    });
    const formData = new FormData();
    formData.append('name', name); formData.append('email', email);
    formData.append('_subject','NAJDA Contact: '+subject);
    formData.append('message', message);
    // Captcha left at default (on) — submitters get a one-time formsubmit.co
    // challenge. Blocks first-pass bot abuse without a third-party widget.
    fetch('https://formsubmit.co/' + encodeURIComponent(NAJDA_CONFIG.CONTACT_EMAIL),{method:'POST',body:formData}).catch(()=>{});
  } catch(err) { console.warn('Contact save error:', err); }

  document.getElementById('contact-form').style.display='none';
  document.getElementById('contact-success').style.display='block';
  showToast('Message sent successfully!','success');
}
