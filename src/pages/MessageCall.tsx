import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Laptop,
  MessageSquare,
  Phone,
  RotateCcw,
  UserCheck,
} from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { AppLayout } from '../components/AppLayout';
import { AlertBanner } from '../components/AlertBanner';
import { VoiceAssistant } from '../components/VoiceAssistant';
import { DEMO_CONTACTS, matchDemoContacts } from '../services/demoService';
import { parseVoiceIntent } from '../hooks/useVoiceCommands';
import { DemoContact, MessageWorkflowState } from '../types/pauzo';

export const MessageCall: React.FC = () => {
  const { settings, goHome, addHistoryEntry, askAndListen, speakPrompt, stopVoice, t } = usePauzo();

  const [workflow, setWorkflow] = useState<MessageWorkflowState>('choosingAction');
  const [actionType, setActionType] = useState<'message' | 'call' | null>(null);
  const [contactInput, setContactInput] = useState('');
  const [selectedContactName, setSelectedContactName] = useState('');
  const [ambiguousMatches, setAmbiguousMatches] = useState<DemoContact[]>([]);
  const [unknownNotice, setUnknownNotice] = useState(false);

  const [messageText, setMessageText] = useState('');
  const [selectedApp, setSelectedApp] = useState<'SMS' | 'WhatsApp' | null>(null);
  const [copied, setCopied] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const mountedRef = useRef(true);
  const stepRunIdRef = useRef(0);

  const isDesktopLike =
    typeof window !== 'undefined' &&
    (window.innerWidth >= 1024 || !('ontouchstart' in window));

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stepRunIdRef.current += 1;
      stopVoice();
    };
  }, [stopVoice]);

  const resetCommunication = () => {
    stepRunIdRef.current += 1;
    stopVoice();
    setWorkflow('choosingAction');
    setActionType(null);
    setContactInput('');
    setSelectedContactName('');
    setAmbiguousMatches([]);
    setUnknownNotice(false);
    setMessageText('');
    setSelectedApp(null);
    setCopied(false);
    setAttempts(0);
  };

  const resolveContactChoice = (name: string) => {
    setSelectedContactName(name);
    setAmbiguousMatches([]);
    setUnknownNotice(false);
    setAttempts(0);
    if (actionType === 'call') {
      setWorkflow('confirmingCall');
    } else {
      setWorkflow('collectingMessage');
    }
  };

  const handleContactSearch = (raw: string) => {
    const intent = parseVoiceIntent(raw);
    if (intent.type === 'cancel') return resetCommunication();
    if (intent.type === 'home') return goHome();
    if (intent.type === 'back') return setWorkflow('choosingAction');

    const cleaned = raw
      .replace(/^(send a message to|message to|message|call|to)\s+/i, '')
      .trim();

    if (!cleaned) {
      setAttempts((a) => a + 1);
      return;
    }

    const { exact, matches } = matchDemoContacts(cleaned);
    if (exact) {
      resolveContactChoice(exact.name);
      return;
    }
    if (matches.length > 1) {
      setAmbiguousMatches(matches);
      setUnknownNotice(false);
      setWorkflow('disambiguatingContact');
      return;
    }

    // Unknown contact: show list or typing option, never guess silently
    setUnknownNotice(true);
    setContactInput(cleaned);
    if (!settings.voiceGuide) {
      speakPrompt(t('mc_unknown_contact'));
    }
  };

  const handleMessageInput = (raw: string) => {
    const intent = parseVoiceIntent(raw);
    if (intent.type === 'cancel') return resetCommunication();
    if (intent.type === 'home') return goHome();
    if (intent.type === 'back') return setWorkflow('selectingContact');

    if (!raw.trim()) {
      setAttempts((a) => a + 1);
      return;
    }
    setMessageText(raw.trim());
    setAttempts(0);
    setWorkflow('reviewingMessage');
  };

  const runCurrentStepVoiceFlow = async (forceSpeak = false) => {
    const runId = ++stepRunIdRef.current;

    if (workflow === 'choosingAction') {
      const res = await askAndListen(t('mc_ask_action'), { forceSpeak });
      if (!mountedRef.current || runId !== stepRunIdRef.current || res.aborted || !res.transcript) return;
      const intent = parseVoiceIntent(res.transcript);
      if (intent.type === 'repeat') return runCurrentStepVoiceFlow(true);
      if (intent.type === 'home') return goHome();
      if (intent.type === 'cancel') return resetCommunication();

      const lower = res.transcript.toLowerCase();
      if (/message|sms|whatsapp|text|செய்தி|ಸಂದೇಶ|సందేశం|संदेश/.test(lower)) {
        setActionType('message');
        setWorkflow('selectingContact');
      } else if (/call|phone|dial|அழை|ಕರೆ|కాల్|कॉल/.test(lower)) {
        setActionType('call');
        setWorkflow('selectingContact');
      } else {
        setAttempts((a) => a + 1);
      }
    } else if (workflow === 'selectingContact') {
      const prompt = unknownNotice
        ? t('mc_unknown_contact')
        : actionType === 'call'
          ? t('mc_ask_who_call')
          : t('mc_ask_who_message');
      const res = await askAndListen(prompt, { forceSpeak });
      if (!mountedRef.current || runId !== stepRunIdRef.current || res.aborted || !res.transcript) return;
      if (parseVoiceIntent(res.transcript).type === 'repeat') return runCurrentStepVoiceFlow(true);
      handleContactSearch(res.transcript);
    } else if (workflow === 'disambiguatingContact') {
      const res = await askAndListen(t('mc_ambiguous_prompt'), { forceSpeak });
      if (!mountedRef.current || runId !== stepRunIdRef.current || res.aborted || !res.transcript) return;
      const intent = parseVoiceIntent(res.transcript);
      if (intent.type === 'repeat') return runCurrentStepVoiceFlow(true);
      if (intent.type === 'back') return setWorkflow('selectingContact');
      if (intent.type === 'cancel') return resetCommunication();
      if (intent.type === 'home') return goHome();

      const found = ambiguousMatches.find((m) =>
        res.transcript.toLowerCase().includes(m.name.toLowerCase())
      );
      if (found) resolveContactChoice(found.name);
      else setAttempts((a) => a + 1);
    } else if (workflow === 'collectingMessage') {
      const res = await askAndListen(t('mc_ask_what_message'), { forceSpeak });
      if (!mountedRef.current || runId !== stepRunIdRef.current || res.aborted || !res.transcript) return;
      if (parseVoiceIntent(res.transcript).type === 'repeat') return runCurrentStepVoiceFlow(true);
      handleMessageInput(res.transcript);
    } else if (workflow === 'reviewingMessage') {
      const res = await askAndListen(`${messageText}. ${t('mc_readback_confirm')}`, { forceSpeak });
      if (!mountedRef.current || runId !== stepRunIdRef.current || res.aborted || !res.transcript) return;
      const intent = parseVoiceIntent(res.transcript);
      if (intent.type === 'repeat') return runCurrentStepVoiceFlow(true);
      if (intent.type === 'cancel') return resetCommunication();
      if (intent.type === 'home') return goHome();
      if (intent.type === 'yes' || intent.type === 'continue') {
        setWorkflow('selectingApplication');
      } else if (intent.type === 'edit' || intent.type === 'no' || intent.type === 'back') {
        setWorkflow('collectingMessage');
      } else {
        setAttempts((a) => a + 1);
      }
    } else if (workflow === 'selectingApplication') {
      const res = await askAndListen(t('mc_ask_app'), { forceSpeak });
      if (!mountedRef.current || runId !== stepRunIdRef.current || res.aborted || !res.transcript) return;
      const intent = parseVoiceIntent(res.transcript);
      if (intent.type === 'repeat') return runCurrentStepVoiceFlow(true);
      if (intent.type === 'back') return setWorkflow('reviewingMessage');
      if (intent.type === 'cancel') return resetCommunication();
      if (intent.type === 'home') return goHome();

      const lower = res.transcript.toLowerCase();
      if (/whatsapp/.test(lower)) {
        setSelectedApp('WhatsApp');
        setWorkflow('confirmingOpen');
      } else if (/sms|text|message/.test(lower)) {
        setSelectedApp('SMS');
        setWorkflow('confirmingOpen');
      } else {
        setAttempts((a) => a + 1);
      }
    } else if (workflow === 'confirmingOpen' && selectedApp) {
      const res = await askAndListen(
        t('mc_confirm_open_app', { app: selectedApp, name: selectedContactName }),
        { forceSpeak }
      );
      if (!mountedRef.current || runId !== stepRunIdRef.current || res.aborted || !res.transcript) return;
      const intent = parseVoiceIntent(res.transcript);
      if (intent.type === 'repeat') return runCurrentStepVoiceFlow(true);
      if (intent.type === 'cancel') return resetCommunication();
      if (intent.type === 'home') return goHome();
      if (intent.type === 'yes' || intent.type === 'continue') {
        launchMessagingApp();
      } else if (intent.type === 'no' || intent.type === 'edit' || intent.type === 'back') {
        setWorkflow('reviewingMessage');
      }
    } else if (workflow === 'confirmingCall') {
      const res = await askAndListen(t('mc_confirm_call', { name: selectedContactName }), { forceSpeak });
      if (!mountedRef.current || runId !== stepRunIdRef.current || res.aborted || !res.transcript) return;
      const intent = parseVoiceIntent(res.transcript);
      if (intent.type === 'repeat') return runCurrentStepVoiceFlow(true);
      if (intent.type === 'cancel') return resetCommunication();
      if (intent.type === 'home') return goHome();
      if (intent.type === 'yes' || intent.type === 'continue') {
        launchCallDialler();
      } else if (intent.type === 'no' || intent.type === 'back') {
        setWorkflow('selectingContact');
      }
    }
  };

  // Automatically speak question and start listening whenever an interactive step becomes active
  useEffect(() => {
    if (!settings.voiceGuide) return;
    if (workflow === 'opened' || workflow === 'callOpened') return;
    runCurrentStepVoiceFlow(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workflow, unknownNotice, settings.voiceGuide]);

  const handleVoiceAction = async () => {
    await runCurrentStepVoiceFlow(true);
  };

  // Use device-only test number if user configured it in Settings; never hardcode real phone numbers
  const targetPhone = settings.testNumber.trim();
  const cleanDigits = targetPhone.replace(/[^\d+]/g, '');

  const buildMessageUrl = () => {
    const encoded = encodeURIComponent(messageText);
    if (selectedApp === 'WhatsApp') {
      return cleanDigits ? `https://wa.me/${cleanDigits.replace(/^\+/, '')}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    }
    return cleanDigits ? `sms:${cleanDigits}?body=${encoded}` : `sms:?body=${encoded}`;
  };

  const launchMessagingApp = () => {
    addHistoryEntry({
      category: 'communication',
      title: `Message to ${selectedContactName}`,
      contactName: selectedContactName,
      status: 'Opened',
    });
    setWorkflow('opened');
    speakPrompt(t('mc_message_opened'));
    const url = buildMessageUrl();
    try {
      const link = document.createElement('a');
      link.href = url;
      if (selectedApp === 'WhatsApp') {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      link.click();
    } catch {
      // Fallback copy UI is shown on opened screen
    }
  };

  const launchCallDialler = () => {
    addHistoryEntry({
      category: 'communication',
      title: `Call to ${selectedContactName}`,
      contactName: selectedContactName,
      status: 'Opened',
    });
    setWorkflow('callOpened');
    speakPrompt(t('mc_dialler_opened'));
    if (cleanDigits) {
      try {
        window.location.href = `tel:${cleanDigits}`;
      } catch {
        // Fallback UI displayed
      }
    }
  };

  const handleCopyFallback = async () => {
    const copyPayload = `${selectedContactName}: ${messageText}`;
    try {
      await navigator.clipboard.writeText(copyPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <AppLayout pageTitle={t('mc_title')}>
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        {isDesktopLike && (
          <div className="flex items-start gap-3 rounded-2xl border border-[#4B1F91]/20 bg-[#F5F1FC] dark:bg-[#231942] px-4 py-3 text-sm sm:text-base text-[#29136F] dark:text-[#E5DBFF]">
            <Laptop className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{t('mc_laptop_notice')}</span>
          </div>
        )}

        <VoiceAssistant
          onSpeakAndListen={handleVoiceAction}
          onRepeat={handleVoiceAction}
          onBack={() => {
            if (workflow === 'selectingContact') {
              setUnknownNotice(false);
              setWorkflow('choosingAction');
            } else if (workflow === 'collectingMessage' || workflow === 'confirmingCall') {
              setUnknownNotice(false);
              setWorkflow('selectingContact');
            } else if (workflow === 'reviewingMessage') setWorkflow('collectingMessage');
            else if (workflow === 'selectingApplication') setWorkflow('reviewingMessage');
            else if (workflow === 'confirmingOpen') setWorkflow('selectingApplication');
            else resetCommunication();
          }}
          onCancel={resetCommunication}
          failedAttempts={attempts}
        />

        {/* Step 0: Message or Call */}
        {workflow === 'choosingAction' && (
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-[#171526] dark:text-white">{t('mc_ask_action')}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => {
                  setActionType('message');
                  setWorkflow('selectingContact');
                }}
                className="min-h-[120px] rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/15 dark:border-white/10 p-6 shadow-sm hover:border-[#FF704D] flex items-center gap-4 text-left cursor-pointer"
              >
                <div className="w-14 h-14 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] flex items-center justify-center shrink-0">
                  <MessageSquare className="w-7 h-7" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xl font-bold text-[#171526] dark:text-white">{t('mc_choice_message')}</p>
                  <p className="text-sm text-[#68647B] dark:text-[#C4BED9]">SMS / WhatsApp</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActionType('call');
                  setWorkflow('selectingContact');
                }}
                className="min-h-[120px] rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/15 dark:border-white/10 p-6 shadow-sm hover:border-[#FF704D] flex items-center gap-4 text-left cursor-pointer"
              >
                <div className="w-14 h-14 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] flex items-center justify-center shrink-0">
                  <Phone className="w-7 h-7" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xl font-bold text-[#171526] dark:text-white">{t('mc_choice_call')}</p>
                  <p className="text-sm text-[#68647B] dark:text-[#C4BED9]">{t('mc_open_dialler')}</p>
                </div>
              </button>
            </div>
          </section>
        )}

        {/* Step 1: Select Contact */}
        {workflow === 'selectingContact' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-6 shadow-sm space-y-5">
            <h2 className="text-2xl font-bold text-[#171526] dark:text-white">
              {actionType === 'call' ? t('mc_ask_who_call') : t('mc_ask_who_message')}
            </h2>

            {unknownNotice && (
              <AlertBanner tone="warning" message={t('mc_unknown_contact')} />
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleContactSearch(contactInput);
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                value={contactInput}
                onChange={(e) => setContactInput(e.target.value)}
                placeholder={t('speak_or_type')}
                className="flex-1 min-h-[50px] rounded-2xl border border-[#4B1F91]/25 dark:border-white/20 bg-[#FAF9FE] dark:bg-[#130E24] px-4 py-2.5 text-lg text-[#171526] dark:text-white"
              />
              <button
                type="submit"
                className="min-h-[50px] px-6 py-2.5 rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] text-white font-bold cursor-pointer"
              >
                {t('continue_label')}
              </button>
            </form>

            {unknownNotice && contactInput.trim() && (
              <button
                type="button"
                onClick={() => resolveContactChoice(contactInput.trim())}
                className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-semibold cursor-pointer"
              >
                {t('continue_label')}: &ldquo;{contactInput.trim()}&rdquo;
              </button>
            )}

            <div className="space-y-2.5">
              <p className="text-sm font-bold text-[#68647B] dark:text-[#C4BED9]">{t('mc_available_contacts')}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DEMO_CONTACTS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => resolveContactChoice(c.name)}
                    className="min-h-[56px] p-4 rounded-2xl border border-[#4B1F91]/15 dark:border-white/15 bg-[#FAF9FE] dark:bg-[#161129] hover:border-[#FF704D] text-left flex items-center gap-3 cursor-pointer"
                  >
                    <UserCheck className="w-5 h-5 text-[#4B1F91] dark:text-[#D9C8FF] shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-bold text-[#171526] dark:text-white">{c.name}</p>
                      <p className="text-xs text-[#68647B] dark:text-[#B9B3CF]">{c.relation}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Ambiguous Contact Disambiguation */}
        {workflow === 'disambiguatingContact' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border-2 border-[#F4B740] p-6 space-y-4">
            <h2 className="text-xl font-bold text-[#171526] dark:text-white">{t('mc_ambiguous_title')}</h2>
            <p className="text-base text-[#68647B] dark:text-[#C4BED9]">{t('mc_ambiguous_prompt')}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ambiguousMatches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => resolveContactChoice(m.name)}
                  className="min-h-[56px] p-4 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] hover:bg-[#4B1F91] hover:text-white text-left font-bold transition-colors cursor-pointer"
                >
                  <p className="text-lg">{m.name}</p>
                  <p className="text-xs opacity-80">{m.relation}</p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Message Step 2: Collect Message */}
        {workflow === 'collectingMessage' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#4B1F91] dark:text-[#D9C8FF]">{selectedContactName}</p>
              <button
                type="button"
                onClick={() => setWorkflow('selectingContact')}
                className="text-sm font-semibold text-[#68647B] dark:text-[#C4BED9] underline cursor-pointer"
              >
                {t('mc_change_recipient')}
              </button>
            </div>
            <h2 className="text-2xl font-bold text-[#171526] dark:text-white">{t('mc_ask_what_message')}</h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleMessageInput(messageText);
              }}
              className="space-y-3"
            >
              <textarea
                rows={3}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder={t('speak_or_type')}
                className="w-full rounded-2xl border border-[#4B1F91]/25 dark:border-white/20 bg-[#FAF9FE] dark:bg-[#130E24] p-4 text-lg text-[#171526] dark:text-white"
              />
              <button
                type="submit"
                disabled={!messageText.trim()}
                className="min-h-[52px] px-7 py-3 rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] disabled:opacity-40 text-white font-bold cursor-pointer"
              >
                {t('continue_label')}
              </button>
            </form>
          </section>
        )}

        {/* Message Step 3: Read Back & Confirm */}
        {workflow === 'reviewingMessage' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/15 dark:border-white/10 p-6 shadow-sm space-y-5">
            <p className="text-sm font-bold text-[#4B1F91] dark:text-[#D9C8FF]">{selectedContactName}</p>
            <div className="rounded-2xl bg-[#F5F1FC] dark:bg-[#231942] p-5 text-xl font-semibold text-[#171526] dark:text-white">
              &ldquo;{messageText}&rdquo;
            </div>
            <h2 className="text-xl font-bold text-[#171526] dark:text-white">{t('mc_readback_confirm')}</h2>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setWorkflow('selectingApplication');
                }}
                className="min-h-[52px] px-7 py-3 rounded-2xl bg-[#238653] hover:bg-[#1B6B42] text-white font-bold cursor-pointer"
              >
                {t('yes')}
              </button>
              <button
                type="button"
                onClick={() => setWorkflow('collectingMessage')}
                className="min-h-[52px] px-5 py-3 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Edit3 className="w-4 h-4" aria-hidden="true" />
                <span>{t('mc_edit_message')}</span>
              </button>
              <button
                type="button"
                onClick={() => speakPrompt(messageText)}
                className="min-h-[52px] px-5 py-3 rounded-2xl border border-[#4B1F91]/20 dark:border-white/20 font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>{t('mc_repeat_message')}</span>
              </button>
              <button
                type="button"
                onClick={() => setWorkflow('selectingContact')}
                className="min-h-[52px] px-5 py-3 rounded-2xl border border-[#4B1F91]/20 dark:border-white/20 font-bold cursor-pointer"
              >
                {t('mc_change_recipient')}
              </button>
            </div>
          </section>
        )}

        {/* Message Step 4: SMS or WhatsApp */}
        {workflow === 'selectingApplication' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-6 shadow-sm space-y-4">
            <h2 className="text-2xl font-bold text-[#171526] dark:text-white">{t('mc_ask_app')}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedApp('SMS');
                  setWorkflow('confirmingOpen');
                }}
                className="min-h-[84px] rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] text-white text-xl font-bold cursor-pointer"
              >
                {t('mc_app_sms')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedApp('WhatsApp');
                  setWorkflow('confirmingOpen');
                }}
                className="min-h-[84px] rounded-2xl bg-[#238653] hover:bg-[#1B6B42] text-white text-xl font-bold cursor-pointer"
              >
                {t('mc_app_whatsapp')}
              </button>
            </div>
          </section>
        )}

        {/* Message Step 5: Explicit Confirmation Before Opening External App */}
        {workflow === 'confirmingOpen' && selectedApp && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border-2 border-[#FF704D] p-6 shadow-sm space-y-4">
            <h2 className="text-xl font-bold text-[#171526] dark:text-white">
              {t('mc_confirm_open_app', { app: selectedApp, name: selectedContactName })}
            </h2>
            <div className="rounded-2xl bg-[#F5F1FC] dark:bg-[#231942] p-4 space-y-1">
              <p className="text-sm font-bold text-[#4B1F91] dark:text-[#D9C8FF]">
                {selectedApp} · {selectedContactName}
              </p>
              <p className="text-lg text-[#171526] dark:text-white">&ldquo;{messageText}&rdquo;</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={launchMessagingApp}
                className="min-h-[52px] px-7 py-3 rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] text-white font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <ExternalLink className="w-5 h-5" aria-hidden="true" />
                <span>{t('yes')}</span>
              </button>
              <button
                type="button"
                onClick={() => setWorkflow('reviewingMessage')}
                className="min-h-[52px] px-6 py-3 rounded-2xl border border-[#4B1F91]/25 dark:border-white/25 font-bold cursor-pointer"
              >
                {t('edit')}
              </button>
            </div>
          </section>
        )}

        {/* Message Step 6: Message Opened (NEVER "Message Sent") */}
        {workflow === 'opened' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#238653]/50 p-6 shadow-sm space-y-5">
            <AlertBanner tone="success" title={t('mc_message_opened')} message={t('mc_opened_note')} />

            <div className="rounded-2xl bg-[#F5F1FC] dark:bg-[#231942] p-4 space-y-2">
              <p className="font-bold text-[#171526] dark:text-white">{selectedContactName}</p>
              <p className="text-base text-[#171526] dark:text-[#E2DDF5]">{messageText}</p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleCopyFallback}
                className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                <span>{copied ? t('copied') : t('copy')}</span>
              </button>
              <button
                type="button"
                onClick={resetCommunication}
                className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#4B1F91] text-white font-bold cursor-pointer"
              >
                {t('done')}
              </button>
            </div>
          </section>
        )}

        {/* Call Step 2: Confirm Call */}
        {workflow === 'confirmingCall' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border-2 border-[#4B1F91]/30 p-6 shadow-sm space-y-4">
            <h2 className="text-2xl font-bold text-[#171526] dark:text-white">
              {t('mc_confirm_call', { name: selectedContactName })}
            </h2>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={launchCallDialler}
                className="min-h-[54px] px-7 py-3 rounded-2xl bg-[#238653] hover:bg-[#1B6B42] text-white text-lg font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Phone className="w-5 h-5" aria-hidden="true" />
                <span>{t('mc_open_dialler')}</span>
              </button>
              <button
                type="button"
                onClick={() => setWorkflow('selectingContact')}
                className="min-h-[54px] px-6 py-3 rounded-2xl border border-[#4B1F91]/25 dark:border-white/25 font-bold cursor-pointer"
              >
                {t('no')}
              </button>
            </div>
          </section>
        )}

        {/* Call Step 3: Dialler Opened */}
        {workflow === 'callOpened' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#238653]/50 p-6 shadow-sm space-y-4">
            <AlertBanner tone="success" title={selectedContactName} message={t('mc_dialler_opened')} />
            {cleanDigits && (
              <a
                href={`tel:${cleanDigits}`}
                className="inline-flex min-h-[50px] px-6 py-3 rounded-2xl bg-[#4B1F91] text-white font-bold items-center gap-2"
              >
                <Phone className="w-5 h-5" aria-hidden="true" />
                <span>{t('mc_open_dialler')}</span>
              </a>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={resetCommunication}
                className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-bold cursor-pointer"
              >
                {t('done')}
              </button>
            </div>
          </section>
        )}
      </div>
    </AppLayout>
  );
};
