document.querySelectorAll('[data-reflection]').forEach(area=>{
  const key='istd-reflection-'+area.dataset.reflection;
  try{area.value=localStorage.getItem(key)||'';}catch{}
  area.oninput=()=>{try{localStorage.setItem(key,area.value);}catch{}};
});
