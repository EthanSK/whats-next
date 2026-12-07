/* What’s Next public site: copy buttons and the simulated example call.
   The example is scripted and runs only in this page. It has no access to
   Codex, chats or pins, and it makes no network requests.
   The Pause motion control is handled by the small script in the page head. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var statusEl = document.querySelector('[data-status]');

  // Calm when the system asks for less motion, or when page motion is off or paused.
  function calm() {
    return Boolean(reduceQuery && reduceQuery.matches) ||
      !root.classList.contains('motion') ||
      root.classList.contains('paused');
  }

  function announce(text) {
    if (!statusEl) return;
    statusEl.textContent = '';
    window.setTimeout(function () {
      statusEl.textContent = text;
    }, 50);
  }

  /* Copy buttons */

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (error) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function selectText(node) {
    var selection = window.getSelection();
    if (!selection) return;
    var range = document.createRange();
    range.selectNodeContents(node);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (button) {
    var target = document.getElementById(button.getAttribute('data-copy'));
    if (!target) return;
    var timer = null;

    function finish(ok) {
      window.clearTimeout(timer);
      if (ok) {
        button.textContent = 'Copied';
        button.classList.add('is-copied');
        announce('Copied');
        timer = window.setTimeout(function () {
          button.textContent = 'Copy';
          button.classList.remove('is-copied');
        }, 2000);
      } else {
        selectText(target);
        announce('Text selected. Copy it with your keyboard.');
      }
    }

    button.addEventListener('click', function () {
      // textContent ignores the <wbr> and nowrap wrappers, so the copied text stays exact.
      var text = target.textContent.trim();
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(
          function () {
            finish(true);
          },
          function () {
            finish(fallbackCopy(text));
          }
        );
      } else {
        finish(fallbackCopy(text));
      }
    });
  });

  /* Example call (simulation) */

  var demo = document.querySelector('[data-demo]');
  if (!demo) return;

  var TITLES = {
    csv: 'Fix CSV export dates',
    invoices: 'Rename invoice PDFs',
    morning: 'Morning Voice call',
    pricing: 'Pricing page copy',
    speaker: 'Speaker switching',
    website: 'Website'
  };

  // Finished chats, newer meaningful activity first (their closure paths are equal).
  // All three are verified finished and at least nine out of ten ready.
  var FINISHED = ['csv', 'invoices', 'morning'];
  // Unfinished chats, shortest whole path to finished first.
  // Pricing page copy was delivered but not read, so it stays unfinished: delivery isn’t review.
  var UNFINISHED = ['pricing', 'speaker'];

  var COUNT = ['No', 'One', 'Two', 'Three'];
  var NUMBER = ['none', 'one', 'two', 'three'];

  // Plain “What’s next?”: one chat, item, status, confidence and effort, action.
  var REPLIES = {
    csv: [
      { label: 'Item', name: 'Fix CSV export dates', text: ' corrects the dates in your exports.' },
      { label: 'Status', text: 'Fixed and tested. It’s routine, so there’s no review to wait for.' },
      { label: 'Confidence and effort', text: 'Ten out of ten it’s done; just your yes.' },
      { label: 'Action', text: 'Can I unpin it?' }
    ],
    invoices: [
      { label: 'Item', name: 'Rename invoice PDFs', text: ' gives your invoices dated file names.' },
      { label: 'Status', text: 'All 48 renamed and spot-checked. It’s routine, so there’s no review to wait for.' },
      { label: 'Confidence and effort', text: 'Nine out of ten it’s done; just your yes.' },
      { label: 'Action', text: 'Can I unpin it?' }
    ],
    morning: [
      { label: 'Item', name: 'Morning Voice call', text: ' ran this morning’s call.' },
      { label: 'Status', text: 'The call ended, and its open task moved to Speaker switching, which took it on.' },
      { label: 'Confidence and effort', text: 'Ten out of ten it’s done; just your yes.' },
      { label: 'Action', text: 'Can I unpin it?' }
    ],
    pricing: [
      { label: 'Item', name: 'Pricing page copy', text: ' rewrites the pricing page.' },
      { label: 'Status', text: 'Needs review. The draft’s been sent, but you haven’t read it yet.' },
      { label: 'Confidence and effort', text: 'I can’t call it ready until you’ve read it; after that, any changes you ask for.' },
      { label: 'Action', text: 'Read the draft and tell me if it’s good to go.' }
    ],
    speaker: [
      { label: 'Item', name: 'Speaker switching', text: ' adds a shortcut to change speakers.' },
      { label: 'Status', text: 'The plan is ready; it needs your default speaker.' },
      { label: 'Effort', text: 'A quick choice now, then a test with real speakers once it’s built.' },
      { label: 'Action', text: 'Which speaker should be the default?' }
    ]
  };

  // “What’s next to unpin?”: one line per ready chat with its evidence, score and what’s left.
  var LIST = {
    csv: ': fixed and tested, and it’s routine, so there’s nothing to review. Ten out of ten; just your yes.',
    invoices: ': all 48 renamed and spot-checked. Nine out of ten; just your yes.',
    morning: ': the call ended, and Speaker switching took over its open task. Ten out of ten; just your yes.'
  };

  var WHY = {
    csv: [
      'Finished chats come first.',
      'It’s a routine fix you didn’t ask to check, so it isn’t waiting on a review.'
    ],
    invoices: [
      'Finished chats come first.',
      'Nine out of ten, because it spot-checked the files rather than opening every one.'
    ],
    morning: [
      'A Voice call’s own chat counts once the call has ended and its open work has a new owner.',
      'It has no other job left.'
    ],
    pricing: [
      'Nothing finished is left to unpin.',
      'Sending you the draft doesn’t mean you’ve read it, so it isn’t finished.',
      'Speaker switching has a quicker next step, but building and a speaker test still follow. This chat is closer to done.',
      'Website is a project chat, so it’s never a cleanup candidate.'
    ],
    speaker: [
      'Pricing page copy was just offered, so it moves on.',
      'Its next step is quick, but building and a test with real speakers still follow.'
    ]
  };

  var LIST_WHY = [
    '“What’s next to unpin?” lists every finished chat it’s at least nine out of ten sure about.',
    'Pricing page copy is left off: you haven’t read the draft, so it isn’t finished.',
    'The list is only a suggestion. Saying a chat’s name isn’t a yes; you pick which ones.',
    'If it couldn’t reach a computer, it would name it and say the list only covers the others.'
  ];

  var list = demo.querySelector('[data-chats]');
  var countEl = demo.querySelector('[data-count]');
  var call = demo.querySelector('[data-call]');
  var transcript = demo.querySelector('[data-transcript]');
  var voiceToggle = demo.querySelector('[data-voice]');
  var sayButtons = demo.querySelectorAll('[data-say]');
  var answerGroup = demo.querySelector('[data-answer-group]');
  var answerButtons = demo.querySelectorAll('[data-answer]');
  var pickGroup = demo.querySelector('[data-pick-group]');
  var pickList = demo.querySelector('[data-pick-list]');
  var pickButtons = demo.querySelectorAll('[data-pick]');
  var pickAll = demo.querySelector('[data-pick="all"]');
  var pickHint = demo.querySelector('[data-pick-hint]');
  var whyBox = demo.querySelector('[data-why]');
  var whyTitle = whyBox.querySelector('h4');
  var whyList = demo.querySelector('[data-why-list]');
  var resetButton = demo.querySelector('[data-reset]');

  var initialList = list.innerHTML;
  var initialTranscript = transcript.innerHTML;
  var timers = [];
  var state;

  function freshState() {
    return {
      pinned: new Set(['csv', 'invoices', 'morning', 'pricing', 'speaker', 'website']),
      declined: new Set(),
      offered: new Set(),
      pending: null,
      pendingList: null,
      busy: false
    };
  }

  function later(fn, ms) {
    timers.push(window.setTimeout(fn, calm() ? Math.min(ms, 250) : ms));
  }

  function clearTimers() {
    timers.forEach(function (id) {
      window.clearTimeout(id);
    });
    timers = [];
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function rowFor(id) {
    return list.querySelector('[data-id="' + id + '"]');
  }

  // Highlight the chats being talked about. Screen readers hear “(picked)” or “(listed)”.
  function pick(ids, flag) {
    ids = ids || [];
    Array.prototype.forEach.call(list.querySelectorAll('.chat'), function (row) {
      var on = ids.indexOf(row.getAttribute('data-id')) !== -1;
      var old = row.querySelector('.sr-only');
      row.classList.toggle('is-picked', on);
      if (old) old.parentNode.removeChild(old);
      if (on) row.querySelector('.chat-title').appendChild(el('span', 'sr-only', flag || ' (picked)'));
    });
  }

  function names(ids) {
    var titles = ids.map(function (id) {
      return TITLES[id];
    });
    if (titles.length < 2) return titles.join('');
    return titles.slice(0, -1).join(', ') + ' and ' + titles[titles.length - 1];
  }

  function turn(who, content) {
    var row = el('div', 'turn ' + (who === 'You' ? 'turn-you' : 'turn-codex'));
    row.appendChild(el('span', 'who', who));
    row.appendChild(typeof content === 'string' ? el('p', null, content) : content);
    return row;
  }

  // Same structure as the example reply: a numbered tag, then the spoken words.
  function replyNode(parts) {
    var paragraph = el('p', 'reply');
    parts.forEach(function (part, index) {
      if (index) paragraph.appendChild(document.createTextNode(' '));
      var seg = el('span', 'seg');
      var tag = el('span', 'tag');
      tag.appendChild(el('span', 'tag-num', String(index + 1)));
      tag.appendChild(document.createTextNode(' '));
      tag.appendChild(el('span', 'tag-label', part.label));
      seg.appendChild(tag);
      seg.appendChild(document.createTextNode(' '));
      var words = el('span', 'seg-text');
      if (part.name) words.appendChild(el('mark', null, part.name));
      words.appendChild(document.createTextNode(part.text));
      seg.appendChild(words);
      paragraph.appendChild(seg);
    });
    return paragraph;
  }

  // The unpin list: every ready chat, then a question about which ones.
  function listNode(ids, question) {
    var box = el('div', 'unpin-list');
    box.appendChild(el('p', null, COUNT[ids.length] + (ids.length === 1 ? ' chat is' : ' chats are') + ' ready to unpin.'));
    var items = el('ul');
    ids.forEach(function (id) {
      var item = el('li');
      item.appendChild(el('mark', null, TITLES[id]));
      item.appendChild(document.createTextNode(LIST[id]));
      items.appendChild(item);
    });
    box.appendChild(items);
    box.appendChild(el('p', null, question));
    return box;
  }

  function startExchange(said) {
    transcript.innerHTML = '';
    transcript.appendChild(turn('You', said));
  }

  function codexSays(content) {
    transcript.appendChild(turn('Codex', content));
  }

  function note(text) {
    transcript.appendChild(el('p', 'note', text));
  }

  function showWhy(items, title) {
    whyList.innerHTML = '';
    whyTitle.textContent = title || 'Why This One';
    if (!items || !items.length) {
      whyBox.hidden = true;
      return;
    }
    items.forEach(function (text) {
      whyList.appendChild(el('li', null, text));
    });
    whyBox.hidden = false;
  }

  function setAnswerOpen(open) {
    answerGroup.hidden = !open;
  }

  function closePick() {
    state.pendingList = null;
    pickGroup.hidden = true;
    pickList.innerHTML = '';
    pickHint.textContent = '';
  }

  function openPick(ids) {
    state.pendingList = ids.slice();
    pickList.innerHTML = '';
    ids.forEach(function (id) {
      var label = el('label', 'tick');
      var box = document.createElement('input');
      box.type = 'checkbox';
      box.value = id;
      label.appendChild(box);
      label.appendChild(document.createTextNode(' '));
      label.appendChild(el('span', null, TITLES[id]));
      pickList.appendChild(label);
    });
    pickAll.textContent = ids.length === 2 ? 'Unpin both' : 'Unpin all ' + NUMBER[ids.length];
    pickHint.textContent = '';
    pickGroup.hidden = false;
  }

  function setBusy(busy) {
    state.busy = busy;
    Array.prototype.forEach.call(sayButtons, function (button) {
      if (busy) {
        button.setAttribute('aria-disabled', 'true');
      } else {
        button.removeAttribute('aria-disabled');
      }
    });
  }

  function updateCount() {
    var n = state.pinned.size;
    countEl.textContent = n + (n === 1 ? ' chat' : ' chats');
  }

  function syncVoice() {
    call.classList.toggle('is-off', !voiceToggle.checked);
  }

  function focusSay() {
    if (sayButtons[0]) sayButtons[0].focus();
  }

  // The row drifts off downstream, then leaves the list.
  function removeRow(id) {
    state.pinned.delete(id);
    updateCount();
    var row = rowFor(id);
    if (!row) return;
    row.classList.remove('is-picked');
    if (calm()) {
      row.parentNode.removeChild(row);
      return;
    }
    var gone = false;
    function finish() {
      if (gone) return;
      gone = true;
      if (row.parentNode) row.parentNode.removeChild(row);
    }
    row.style.maxHeight = row.scrollHeight + 'px';
    void row.offsetHeight;
    row.classList.add('is-leaving');
    row.addEventListener('transitionend', function (event) {
      if (event.propertyName === 'max-height') finish();
    });
    later(finish, 750);
  }

  // A few painted question marks pop out of the button you pressed. Decorative only.
  var POP_COLOURS = ['#E8A33D', '#43C9B8', '#F1E6D3', '#D86A4E'];
  function burst(button) {
    if (calm()) return;
    var from = button.getBoundingClientRect();
    var box = demo.getBoundingClientRect();
    for (var i = 0; i < 6; i += 1) {
      var mark = el('span', 'q-pop', '?');
      mark.setAttribute('aria-hidden', 'true');
      mark.style.left = (from.left - box.left + from.width * (0.15 + 0.7 * Math.random())) + 'px';
      mark.style.top = (from.top - box.top) + 'px';
      mark.style.color = POP_COLOURS[i % POP_COLOURS.length];
      mark.style.setProperty('--dx', Math.round((Math.random() * 2 - 1) * 70) + 'px');
      mark.style.setProperty('--dy', Math.round(-50 - Math.random() * 80) + 'px');
      mark.style.setProperty('--r', Math.round((Math.random() * 2 - 1) * 50) + 'deg');
      demo.appendChild(mark);
      window.setTimeout(mark.remove.bind(mark), 1400);
    }
  }

  // Asking again counts as “not now” for anything still waiting on an answer.
  function dropPending() {
    if (state.pending) {
      state.declined.add(state.pending);
      state.pending = null;
    }
    if (state.pendingList) {
      state.pendingList.forEach(function (id) {
        state.declined.add(id);
      });
      closePick();
    }
    setAnswerOpen(false);
  }

  function ask(kind) {
    if (state.busy) return;
    dropPending();
    startExchange(kind === 'unpin' ? 'What’s next to unpin?' : 'What’s next?');

    if (!voiceToggle.checked) {
      pick(null);
      note('No Voice call, so What’s Next stays off. Codex answers this like any typed question.');
      showWhy(null);
      return;
    }

    var ready = FINISHED.filter(function (id) {
      return state.pinned.has(id) && !state.declined.has(id);
    });
    var finishedStillPinned = FINISHED.filter(function (id) {
      return state.pinned.has(id);
    });
    var saidNotNow = finishedStillPinned.filter(function (id) {
      return state.declined.has(id);
    });

    if (kind === 'unpin') {
      offerList(ready, finishedStillPinned, saidNotNow);
      return;
    }

    if (ready.length) {
      var chosen = ready[0];
      var why = WHY[chosen].slice();
      var others = ready.slice(1);
      if (others.length === 1) {
        why.push(TITLES[others[0]] + ' is finished too, but this one has newer activity.');
      } else if (others.length > 1) {
        why.push(COUNT[others.length] + ' other chats are finished too, but this one has the newest activity.');
      }
      pick([chosen]);
      codexSays(replyNode(REPLIES[chosen]));
      state.pending = chosen;
      setAnswerOpen(true);
      showWhy(why);
      return;
    }

    var open = UNFINISHED.filter(function (id) {
      return !state.offered.has(id);
    });
    if (open.length) {
      var next = open[0];
      var reasons = WHY[next].slice();
      if (next === 'pricing' && finishedStillPinned.length) {
        reasons[0] = 'You said not now to the finished chats, so it moves on to unfinished work.';
      }
      pick([next]);
      codexSays(replyNode(REPLIES[next]));
      state.offered.add(next);
      showWhy(reasons);
      return;
    }

    pick(null);
    note('That’s every chat in this example. Reset to start again.');
    showWhy(null);
  }

  // “What’s next to unpin?” lists every ready chat, then waits for you to say which ones.
  function offerList(ready, finishedStillPinned, saidNotNow) {
    if (!ready.length) {
      pick(null);
      if (finishedStillPinned.length) {
        codexSays('Nothing else is ready to unpin. You said not now to ' + names(finishedStillPinned) + '.');
      } else {
        codexSays('Nothing is ready to unpin. Pricing page copy still needs your review.');
      }
      showWhy(['“What’s next to unpin?” only lists finished chats it’s at least nine out of ten sure about.']);
      return;
    }

    var why = LIST_WHY.slice();
    if (saidNotNow.length) {
      why.splice(1, 0, 'You said not now to ' + names(saidNotNow) + ', so it doesn’t offer ' + (saidNotNow.length === 1 ? 'it' : 'them') + ' again.');
    }

    pick(ready, ' (listed)');
    if (ready.length === 1) {
      // One ready chat: a plain yes or not now, exactly like a single offer.
      codexSays(listNode(ready, 'Can I unpin it?'));
      state.pending = ready[0];
      setAnswerOpen(true);
      showWhy(why, 'Why This One');
      return;
    }
    codexSays(listNode(ready, 'Which ones should I unpin?'));
    openPick(ready);
    showWhy(why, 'Why These');
  }

  function answer(yes) {
    var id = state.pending;
    if (!id || state.busy) return;
    state.pending = null;
    setAnswerOpen(false);
    transcript.appendChild(turn('You', yes ? 'Yes, unpin it.' : 'Not now.'));

    if (!yes) {
      state.declined.add(id);
      pick(null);
      codexSays('Okay, it stays pinned.');
      showWhy(['It moves on instead of offering the same chat again.']);
      focusSay();
      return;
    }

    setBusy(true);
    focusSay();
    codexSays('Unpinning ' + TITLES[id] + ' now.');
    showWhy(null);
    later(function () {
      removeRow(id);
      later(function () {
        codexSays('Done. I checked Pinned again and it’s gone.');
        showWhy(['It confirms the chat is gone before it moves on to the next one.']);
        setBusy(false);
      }, 700);
    }, 700);
  }

  // Your answer to the list. Only the chats you name are unpinned; the rest stay pinned.
  function choose(kind) {
    var offered = state.pendingList;
    if (!offered || state.busy) return;
    var approved;
    if (kind === 'none') {
      approved = [];
    } else if (kind === 'all') {
      approved = offered.slice();
    } else {
      approved = offered.filter(function (id) {
        var box = pickList.querySelector('input[value="' + id + '"]');
        return box && box.checked;
      });
      if (!approved.length) {
        pickHint.textContent = 'Tick at least one chat, or choose Not now.';
        announce('Tick at least one chat, or choose Not now.');
        return;
      }
    }
    var kept = offered.filter(function (id) {
      return approved.indexOf(id) === -1;
    });
    closePick();
    kept.forEach(function (id) {
      state.declined.add(id);
    });

    if (!approved.length) {
      transcript.appendChild(turn('You', 'Not now.'));
      pick(null);
      codexSays('Okay, they stay pinned.');
      showWhy(['It moves on instead of offering the same chats again.']);
      focusSay();
      return;
    }

    var said;
    if (kind === 'all') {
      said = offered.length === 2 ? 'Unpin both.' : 'Unpin all ' + NUMBER[offered.length] + '.';
    } else {
      said = 'Unpin ' + names(approved) + '.';
    }
    transcript.appendChild(turn('You', said));
    if (kept.length) {
      codexSays('Okay. ' + names(kept) + (kept.length === 1 ? ' stays' : ' stay') + ' pinned.');
    }
    unpinEach(approved);
  }

  // One at a time: recheck, unpin, confirm it’s gone, then the next.
  function unpinEach(ids) {
    setBusy(true);
    focusSay();
    showWhy(['It rechecks each chat just before unpinning it, and confirms it’s gone before the next one.']);
    var index = 0;

    function step() {
      if (index >= ids.length) {
        pick(null);
        codexSays(ids.length === 1
          ? 'Done. I checked Pinned again and it’s gone.'
          : 'Done. ' + (ids.length === 2 ? 'Both are' : 'All ' + NUMBER[ids.length] + ' are') + ' gone; I checked Pinned after each one.');
        showWhy(['It confirms each chat is gone before it moves on to the next one.']);
        setBusy(false);
        return;
      }
      var id = ids[index];
      index += 1;
      pick([id]);
      codexSays('Rechecked ' + TITLES[id] + '. Unpinning it now.');
      later(function () {
        removeRow(id);
        later(function () {
          if (index < ids.length) codexSays('It’s gone from Pinned.');
          step();
        }, 700);
      }, 700);
    }

    step();
  }

  function reset() {
    clearTimers();
    list.innerHTML = initialList;
    transcript.innerHTML = initialTranscript;
    state = freshState();
    voiceToggle.checked = true;
    syncVoice();
    updateCount();
    setAnswerOpen(false);
    closePick();
    showWhy(null);
    setBusy(false);
  }

  Array.prototype.forEach.call(sayButtons, function (button) {
    button.addEventListener('click', function () {
      if (!state.busy) burst(button);
      ask(button.getAttribute('data-say'));
    });
  });

  Array.prototype.forEach.call(answerButtons, function (button) {
    button.addEventListener('click', function () {
      answer(button.getAttribute('data-answer') === 'yes');
    });
  });

  Array.prototype.forEach.call(pickButtons, function (button) {
    button.addEventListener('click', function () {
      choose(button.getAttribute('data-pick'));
    });
  });

  voiceToggle.addEventListener('change', function () {
    syncVoice();
    if (!voiceToggle.checked && (state.pending || state.pendingList)) {
      state.pending = null;
      setAnswerOpen(false);
      closePick();
      pick(null);
    }
  });

  resetButton.addEventListener('click', reset);

  state = freshState();
  syncVoice();
  updateCount();
})();
