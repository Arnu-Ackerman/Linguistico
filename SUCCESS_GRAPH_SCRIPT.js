(function(){
  const positions = {
    A1: {x:'2%',  y:'4%',  title:'A1 · First contact',        text:'Understand very simple questions, basic introductions and everyday words.'},
    A2: {x:'18%', y:'17%', title:'A2 · Everyday explorer',    text:'Handle practical situations, talk about routines and understand more of daily life.'},
    B1: {x:'34%', y:'28%', title:'B1 · Connected worlds',     text:'Speak more independently, explain opinions and follow longer messages.'},
    B2: {x:'48%', y:'38%', title:'B2 · Professional horizon', text:'Communicate effectively in complex contexts, study and work situations.'},
    C1: {x:'65%', y:'55%', title:'C1 · Beyond fluency',       text:'Use nuanced language, persuade others and understand subtle meaning.'},
    C2: {x:'87%', y:'83%', title:'C2 · Language mastery',     text:'Interpret advanced ideas, adapt your tone and communicate with precision.'}
  };

  const avatar = document.getElementById('student-avatar');
  const card = document.getElementById('success-metric-card');
  const buttons = Array.from(document.querySelectorAll('[data-graph-level]'));

  if(!avatar || !card || !buttons.length) return;

  function setLevel(level){
    const data = positions[level];
    if(!data) return;
    avatar.style.setProperty('--avatar-x', data.x);
    avatar.style.setProperty('--avatar-y', data.y);
    const title = card.querySelector('strong');
    const text = card.querySelector('p');
    if(title) title.textContent = data.title;
    if(text) text.textContent = data.text;

    buttons.forEach(btn=>{
      const active = btn.dataset.graphLevel === level;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  buttons.forEach(btn=>{
    btn.addEventListener('click', ()=> setLevel(btn.dataset.graphLevel));
  });

  let autoIndex = 0;
  const order = ['A1','A2','B1','B2','C1','C2'];
  const section = document.getElementById('success-graph');

  const observer = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        autoIndex = 0;
        setLevel(order[0]);
        const interval = setInterval(()=>{
          autoIndex++;
          if(autoIndex >= order.length){
            clearInterval(interval);
            return;
          }
          setLevel(order[autoIndex]);
        }, 850);
        observer.disconnect();
      }
    });
  }, {threshold:0.35});

  if(section) observer.observe(section);
})();