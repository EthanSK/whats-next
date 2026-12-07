/* What’s Next public site: copy buttons and the simulated example call.
   The example is scripted and runs only in this page. It has no access to
   Codex, chats or pins, and it makes no network requests. */
(function () {
  'use strict';

  var reduceMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  var statusEl = document.querySelector('[data-status]');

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
    morning: 'Morning Voice call',
    pricing: 'Pricing page copy',
    speaker: 'Speaker switching',
    website: 'Website'
  };

  // Finished chats, newer meaningful activity first (their closure paths are equal).
  var FINISHED = ['csv', 'morning'];
  // Unfinished chats, shortest whole path to finished first.
  var UNFINISHED = ['pricing', 'speaker'];

  var REPLIES = {
    csv: [
      { label: 'Item', name: 'Fix CSV export dates', text: ' corrects the dates in your exports.' },
      { label: 'Status', text: 'Tested, and you checked the file.' },
      { label: 'Confidence · effort', text: 'Ten out of ten it’s done; just your yes.' },
      { label: 'Action', text: 'Can I unpin it?' }
    ],
    morning: [
      { label: 'Item', name: 'Morning Voice call', text: ' ran this morning’s call.' },
      { label: 'Status', text: 'The call ended, and its open task moved to Speaker switching, which took it on.' },
      { label: 'Confidence · effort', text: 'Ten out of ten it’s done; just your yes.' },
      { label: 'Action', text: 'Can I unpin it?' }
    ],
    pricing: [
      { label: 'Item', name: 'Pricing page copy', text: ' rewrites the pricing page.' },
      { label: 'Status', text: 'The draft is written and checked; it’s waiting for your review.' },
      { label: 'Effort', text: 'Your review, plus any changes you ask for.' },
      { label: 'Action', text: 'Read the draft and tell me if it’s good to go.' }
    ],
    speaker: [
      { label: 'Item', name: 'Speaker switching', text: ' adds a shortcut to change speakers.' },
      { label: 'Status', text: 'The plan is ready; it needs your default speaker.' },
      { label: 'Effort', text: 'A quick choice now, then a test with real speakers once it’s built.' },
      { label: 'Action', text: 'Which speaker should be the default?' }
    ]
  };

  var WHY = {
    csv: [
      'Finished chats come first.',
      'Morning Voice call is finished too, but this one has newer activity.'
    ],
    morning: [
      'A Voice call’s own chat counts once the call has ended and its open work has a new owner.',
      'It has no other job left.'
    ],
    pricing: [
      'Nothing finished is left to unpin.',
      'Speaker switching has a quicker next step, but building and a speaker test still follow. This chat is closer to done.',
      'Website is a project chat, so it’s never a cleanup candidate.'
    ],
    speaker: [
      'Pricing page copy was just offered, so it moves on.',
      'Its next step is quick, but building and a test with real speakers still follow.'
    ]
  };

  var list = demo.querySelector('[data-chats]');
  var countEl = demo.querySelector('[data-count]');
  var call = demo.querySelector('[data-call]');
  var transcript = demo.querySelector('[data-transcript]');
  var voiceToggle = demo.querySelector('[data-voice]');
  var sayButtons = demo.querySelectorAll('[data-say]');
  var answerGroup = demo.querySelector('[data-answer-group]');
  var answerButtons = demo.querySelectorAll('[data-answer]');
  var whyBox = demo.querySelector('[data-why]');
  var whyList = demo.querySelector('[data-why-list]');
  var resetButton = demo.querySelector('[data-reset]');

  var initialList = list.innerHTML;
  var initialTranscript = transcript.innerHTML;
  var timers = [];
  var state;

  function freshState() {
    return {
      pinned: new Set(['csv', 'morning', 'pricing', 'speaker', 'website']),
      declined: new Set(),
      offered: new Set(),
      pending: null,
      busy: false
    };
  }

  function later(fn, ms) {
    timers.push(window.setTimeout(fn, reduceMotion ? Math.min(ms, 250) : ms));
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

  function pick(id) {
    Array.prototype.forEach.call(list.querySelectorAll('.chat'), function (row) {
      var on = row.getAttribute('data-id') === id;
      var flag = row.querySelector('.sr-only');
      row.classList.toggle('is-picked', on);
      if (on && !flag) {
        row.querySelector('.chat-title').appendChild(el('span', 'sr-only', ' (picked)'));
      } else if (!on && flag) {
        flag.parentNode.removeChild(flag);
      }
    });
  }

  function names(ids) {
    return ids
      .map(function (id) {
        return TITLES[id];
      })
      .join(' and ');
  }

  function turn(who, content) {
    var row = el('div', 'turn ' + (who === 'You' ? 'turn-you' : 'turn-codex'));
    row.appendChild(el('span', 'who', who));
    row.appendChild(typeof content === 'string' ? el('p', null, content) : content);
    return row;
  }

  function replyNode(parts) {
    var paragraph = el('p', 'reply');
    parts.forEach(function (part, index) {
      if (index) paragraph.appendChild(document.createTextNode(' '));
      var seg = el('span', 'seg');
      seg.appendChild(el('span', 'tag', index + 1 + ' ' + part.label));
      if (part.name) seg.appendChild(el('mark', null, part.name));
      seg.appendChild(document.createTextNode(part.text));
      paragraph.appendChild(seg);
    });
    return paragraph;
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

  function showWhy(items) {
    whyList.innerHTML = '';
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

  function removeRow(id) {
    state.pinned.delete(id);
    updateCount();
    var row = rowFor(id);
    if (!row) return;
    row.classList.remove('is-picked');
    if (reduceMotion) {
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
    later(finish, 650);
  }

  function ask(kind) {
    if (state.busy) return;
    if (state.pending) {
      state.declined.add(state.pending);
      state.pending = null;
    }
    setAnswerOpen(false);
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
    if (ready.length) {
      var chosen = ready[0];
      pick(chosen);
      codexSays(replyNode(REPLIES[chosen]));
      state.pending = chosen;
      setAnswerOpen(true);
      showWhy(WHY[chosen]);
      return;
    }

    var finishedStillPinned = FINISHED.filter(function (id) {
      return state.pinned.has(id);
    });

    if (kind === 'unpin') {
      pick(null);
      if (finishedStillPinned.length) {
        codexSays('Nothing else is ready to unpin. You said not now to ' + names(finishedStillPinned) + '.');
      } else {
        codexSays('Nothing is ready to unpin. Pricing page copy still needs your review.');
      }
      showWhy(['“What’s next to unpin?” only looks at finished chats.']);
      return;
    }

    var open = UNFINISHED.filter(function (id) {
      return !state.offered.has(id);
    });
    if (open.length) {
      var next = open[0];
      var why = WHY[next].slice();
      if (next === 'pricing' && finishedStillPinned.length) {
        why[0] = 'You said not now to the finished chats, so it moves on to unfinished work.';
      }
      pick(next);
      codexSays(replyNode(REPLIES[next]));
      state.offered.add(next);
      showWhy(why);
      return;
    }

    pick(null);
    note('That’s every chat in this example. Reset to start again.');
    showWhy(null);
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

  function reset() {
    clearTimers();
    list.innerHTML = initialList;
    transcript.innerHTML = initialTranscript;
    state = freshState();
    voiceToggle.checked = true;
    syncVoice();
    updateCount();
    setAnswerOpen(false);
    showWhy(null);
    setBusy(false);
  }

  Array.prototype.forEach.call(sayButtons, function (button) {
    button.addEventListener('click', function () {
      ask(button.getAttribute('data-say'));
    });
  });

  Array.prototype.forEach.call(answerButtons, function (button) {
    button.addEventListener('click', function () {
      answer(button.getAttribute('data-answer') === 'yes');
    });
  });

  voiceToggle.addEventListener('change', function () {
    syncVoice();
    if (!voiceToggle.checked && state.pending) {
      state.pending = null;
      setAnswerOpen(false);
      pick(null);
    }
  });

  resetButton.addEventListener('click', reset);

  state = freshState();
  syncVoice();
  updateCount();
})();
