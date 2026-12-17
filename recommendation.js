(() => {
  const {rail} = window.analysisData;
  const format = value => Math.round(value).toLocaleString('ko-KR') + '명';
  const labels = ['지난주만 반영', '4주간 비중을 다르게', '4주간 25%씩 반영'];
  const improvement = 100 * (1 - rail.mean[2] / rail.mean[0]);
  document.getElementById('gain').innerHTML = `<span data-count="${improvement.toFixed(1)}" data-dec="1">${improvement.toFixed(1)}</span>%`;
  const top = Math.max(...rail.mean);
  document.getElementById('forecast-bars').innerHTML = rail.mean.map((error, index) => `
    <div class="br2${index === 2 ? ' best' : ''}" data-a="fade" style="--d:${(.45 + index * .12).toFixed(2)}s">
      <span class="t">${labels[index]}</span>
      <div class="tr"><i style="--v:${(error / top).toFixed(4)};--d:${(.6 + index * .12).toFixed(2)}s"></i></div>
      <span class="v"><span data-count="${error.toFixed(1)}" data-dec="1">${error.toFixed(1)}</span>명</span>
    </div>`).join('');

  // 관광 안내에서 골목 카페를 확인한 후보 중 이동 조건에 맞는 역을 비교합니다.
  // 막대는 한 번만 그리고, 이동 범위를 바꾸면 강조만 옮깁니다.
  const origin = rail.origin[4];
  const options = document.getElementById('options');
  const row = (name, note, count, index, cls) => `
    <div class="br2 ${cls}" data-a="fade" style="--d:${(.45 + index * .1).toFixed(2)}s">
      <span class="t">${name}<small>${note}</small></span>
      <div class="tr"><i style="--v:${(count / origin).toFixed(4)};--d:${(.6 + index * .1).toFixed(2)}s"></i></div>
      <span class="v"><span data-count="${Math.round(count)}">${Math.round(count).toLocaleString('ko-KR')}</span>명</span>
    </div>`;
  options.innerHTML = row('서면', '출발지', origin, 0, 'origin') +
    rail.candidates.map((item, index) => row(item.place, `${item.stops}정거장 · 역 500m 내 카페 ${item.cafes}곳`, item.count, index + 1, 'cand')).join('');
  const rows = [...options.querySelectorAll('.cand')];
  const pick = document.querySelector('.mt-pick');
  const buttons = document.querySelectorAll('.limits button');
  function recommend(limit) {
    buttons.forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.limit) === limit));
    const eligible = rail.candidates.filter(item => item.stops <= limit && item.count < origin);
    eligible.sort((a, b) => a.count - b.count || a.stops - b.stops);
    const best = eligible[0];
    document.getElementById('choice').textContent = best?.place || '다른 시간대';
    document.getElementById('reason').textContent = best
      ? `${best.station}역까지 ${best.stops}정거장 · 예상 하차 ${format(best.count)}`
      : '조건에 맞는 후보가 없습니다.';
    document.getElementById('observed').textContent = best
      ? `이날 실제 하차 인원은 ${format(best.actual)}이었습니다.`
      : '';
    rail.candidates.forEach((item, index) => {
      rows[index].classList.toggle('chosen', item === best);
      rows[index].classList.toggle('outside', !eligible.includes(item));
    });
    pick.classList.remove('mt-re'); void pick.offsetWidth; pick.classList.add('mt-re');
  }
  buttons.forEach(button => button.addEventListener('click', () => recommend(Number(button.dataset.limit))));
  recommend(10);

})();
