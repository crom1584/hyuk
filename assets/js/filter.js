// 카테고리 페이지의 연령대/성별 필터
document.addEventListener('DOMContentLoaded', () => {
  const grid = document.getElementById('filterable-grid');
  if (!grid) return;

  const cards = grid.querySelectorAll('.trend-card');
  const ageChips = document.querySelectorAll('[data-age]');
  const genderChips = document.querySelectorAll('[data-gender]');
  const emptyMsg = document.getElementById('filter-empty');

  let activeAge = 'all';
  let activeGender = 'all';

  function applyFilter() {
    let visibleCount = 0;
    cards.forEach((card) => {
      const ages = (card.dataset.age || '').split(',');
      const gender = card.dataset.gender || 'all';
      const ageMatch = activeAge === 'all' || ages.includes(activeAge);
      const genderMatch = activeGender === 'all' || gender === 'all' || gender === activeGender;
      const show = ageMatch && genderMatch;
      card.style.display = show ? '' : 'none';
      if (show) visibleCount++;
    });
    if (emptyMsg) emptyMsg.style.display = visibleCount === 0 ? 'flex' : 'none';
  }

  ageChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      ageChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      activeAge = chip.dataset.age;
      applyFilter();
    });
  });

  genderChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      genderChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      activeGender = chip.dataset.gender;
      applyFilter();
    });
  });
});
