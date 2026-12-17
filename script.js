const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');
menuToggle.addEventListener('click', () => {
  const open = mainNav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});
mainNav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  mainNav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}));

const checkboxes = [...document.querySelectorAll('#checkItems input[type="checkbox"]')];
const progressCount = document.getElementById('progressCount');
const progressBar = document.getElementById('progressBar');
function updateProgress() {
  const count = checkboxes.filter(box => box.checked).length;
  progressCount.textContent = `${count}/${checkboxes.length}`;
  progressBar.style.width = `${count / checkboxes.length * 100}%`;
}
checkboxes.forEach(box => box.addEventListener('change', updateProgress));
document.getElementById('resetChecklist').addEventListener('click', () => {
  checkboxes.forEach(box => box.checked = false);
  updateProgress();
});

const quizOptions = [...document.querySelectorAll('.quiz-option')];
const feedback = document.getElementById('quizFeedback');
quizOptions.forEach(option => option.addEventListener('click', () => {
  quizOptions.forEach(button => button.classList.remove('correct', 'wrong'));
  const correct = option.dataset.correct === 'true';
  option.classList.add(correct ? 'correct' : 'wrong');
  feedback.textContent = correct
    ? 'Correct! Reducing outdoor exposure and keeping your child in cleaner indoor air can help lower exposure to haze.'
    : 'Not quite. The safer choice is to reduce outdoor activities and keep your child in cleaner indoor air.';
}));
document.getElementById('quizReset').addEventListener('click', () => {
  quizOptions.forEach(button => button.classList.remove('correct', 'wrong'));
  feedback.textContent = 'Choose an answer to see the explanation.';
});
