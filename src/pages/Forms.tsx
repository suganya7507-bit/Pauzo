import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  FileText,
  ImagePlus,
  PlusCircle,
  Printer,
  Save,
  Trash2,
  Volume2,
} from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { AppLayout } from '../components/AppLayout';
import { AlertBanner } from '../components/AlertBanner';
import { VoiceAssistant } from '../components/VoiceAssistant';
import { FormField } from '../components/FormField';
import { SAMPLE_FORM_TEMPLATES } from '../services/demoService';
import { digitsReadback, parseVoiceIntent } from '../hooks/useVoiceCommands';
import { FormFieldDef, FormWorkflowState } from '../types/pauzo';
import { TranslationKey } from '../translations/en';

interface FieldAnswer {
  value: string;
  skipped?: boolean;
}

export const Forms: React.FC = () => {
  const {
    settings,
    goHome,
    addHistoryEntry,
    savedForms,
    persistSavedForm,
    askAndListen,
    speakPrompt,
    stopVoice,
    voiceState,
    t,
  } = usePauzo();

  const [workflow, setWorkflow] = useState<FormWorkflowState>('selectingForm');
  const [activeFormTitle, setActiveFormTitle] = useState('');
  const [fields, setFields] = useState<FormFieldDef[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, FieldAnswer>>({});
  const [draftValue, setDraftValue] = useState('');
  const [awaitingFieldConfirm, setAwaitingFieldConfirm] = useState(false);
  const [spellMode, setSpellMode] = useState(false);

  // Create New Form state
  const [customFieldNames, setCustomFieldNames] = useState<string[]>([]);
  const [customFieldDraft, setCustomFieldDraft] = useState('');
  const [customLimitError, setCustomLimitError] = useState(false);

  // Upload Image state
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(null);
  const [uploadedEntries, setUploadedEntries] = useState<{ label: string; value: string }[]>([]);
  const [uploadFieldLabel, setUploadFieldLabel] = useState('');
  const [uploadFieldValue, setUploadFieldValue] = useState('');

  const [attempts, setAttempts] = useState(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    if (settings.voiceGuide) {
      speakPrompt(t('forms_ask_which'));
    }
    return () => {
      mountedRef.current = false;
      stopVoice();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getFieldLabel = (f: FormFieldDef) => {
    if (f.customLabel) return f.customLabel;
    if (f.labelKey) return t(f.labelKey as TranslationKey);
    return f.id;
  };

  const resetForms = () => {
    stopVoice();
    setWorkflow('selectingForm');
    setActiveFormTitle('');
    setFields([]);
    setCurrentIdx(0);
    setAnswers({});
    setDraftValue('');
    setAwaitingFieldConfirm(false);
    setSpellMode(false);
    setCustomFieldNames([]);
    setCustomFieldDraft('');
    setCustomLimitError(false);
    setUploadedPreviewUrl(null);
    setUploadedEntries([]);
    setAttempts(0);
  };

  const startTemplateForm = (templateId: string) => {
    const tpl = SAMPLE_FORM_TEMPLATES.find((item) => item.id === templateId);
    if (!tpl) return;
    const title = t(tpl.titleKey as TranslationKey);
    setActiveFormTitle(title);
    setFields(tpl.fields);
    setCurrentIdx(0);
    setAnswers({});
    setDraftValue('');
    setAwaitingFieldConfirm(false);
    setSpellMode(false);
    setWorkflow('collectingFields');
    const firstLabel = getFieldLabel(tpl.fields[0]);
    speakPrompt(firstLabel);
  };

  const currentField = fields[currentIdx];

  const moveToNextFieldOrReview = (nextAnswers: Record<string, FieldAnswer>) => {
    if (currentIdx + 1 < fields.length) {
      const nextIdx = currentIdx + 1;
      setCurrentIdx(nextIdx);
      const nextF = fields[nextIdx];
      setDraftValue(nextAnswers[nextF.id]?.value || '');
      setAwaitingFieldConfirm(false);
      setSpellMode(false);
      speakPrompt(getFieldLabel(nextF));
    } else {
      setAwaitingFieldConfirm(false);
      setWorkflow('reviewingAnswers');
      speakPrompt(t('forms_review_title'));
    }
  };

  const confirmCurrentFieldYes = () => {
    if (!currentField) return;
    const cleaned = spellMode ? draftValue.replace(/\s+/g, '') : draftValue.trim();
    const nextAnswers = {
      ...answers,
      [currentField.id]: { value: cleaned, skipped: false },
    };
    setAnswers(nextAnswers);
    moveToNextFieldOrReview(nextAnswers);
  };

  const handleFieldVoiceSpeak = async () => {
    if (!currentField) return;
    const label = getFieldLabel(currentField);
    const res = await askAndListen(label, { forceSpeak: true });
    if (!mountedRef.current || !res.transcript) return;

    const intent = parseVoiceIntent(res.transcript);
    if (intent.type === 'cancel') return resetForms();
    if (intent.type === 'home') return goHome();
    if (intent.type === 'skip' && currentField.optional) {
      const nextAnswers = { ...answers, [currentField.id]: { value: '', skipped: true } };
      setAnswers(nextAnswers);
      moveToNextFieldOrReview(nextAnswers);
      return;
    }

    const processed = spellMode ? res.transcript.replace(/\s+/g, '') : res.transcript.trim();
    setDraftValue(processed);
    setAwaitingFieldConfirm(true);
    const spokenVal = currentField.type === 'number' ? digitsReadback(processed) : processed;
    await speakPrompt(`${spokenVal}. ${t('forms_correct_question')}`, { forceSpeak: true });
  };

  const readAllAnswersAloud = async () => {
    const summary = fields
      .map((f) => {
        const ans = answers[f.id];
        const val = ans?.skipped ? t('skip') : f.type === 'number' ? digitsReadback(ans?.value || '') : ans?.value || '';
        return `${getFieldLabel(f)}: ${val}`;
      })
      .join('. ');
    await speakPrompt(`${summary}. ${t('forms_correct_question')}`, { forceSpeak: true });
  };

  const handleReviewVoiceCommand = async () => {
    const res = await askAndListen(t('forms_review_say_change'), { forceSpeak: true });
    if (!mountedRef.current || !res.transcript) return;
    const lower = res.transcript.toLowerCase();
    const matchedIdx = fields.findIndex((f) => lower.includes(getFieldLabel(f).toLowerCase()));
    if (matchedIdx >= 0) {
      setCurrentIdx(matchedIdx);
      setDraftValue(answers[fields[matchedIdx].id]?.value || '');
      setAwaitingFieldConfirm(false);
      setWorkflow('collectingFields');
      speakPrompt(getFieldLabel(fields[matchedIdx]));
      return;
    }
    const intent = parseVoiceIntent(res.transcript);
    if (intent.type === 'yes' || intent.type === 'continue') {
      handleSaveForm();
    }
  };

  const handleSaveForm = () => {
    const recordFields = fields.map((f) => ({
      label: getFieldLabel(f),
      value: answers[f.id]?.value || '',
      skipped: answers[f.id]?.skipped,
    }));
    persistSavedForm({
      formTitle: activeFormTitle,
      fields: recordFields,
    });
    addHistoryEntry({
      category: 'form',
      title: activeFormTitle,
      status: 'Saved',
    });
    setWorkflow('saved');
    speakPrompt(t('forms_saved_success'));
  };

  // Create New Form helpers
  const addCustomField = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    const intent = parseVoiceIntent(clean);
    if (intent.type === 'done') {
      if (customFieldNames.length > 0) setWorkflow('confirmingCustomFields');
      return;
    }
    if (customFieldNames.length >= 8) {
      setCustomLimitError(true);
      speakPrompt(t('forms_custom_limit'));
      return;
    }
    setCustomLimitError(false);
    setCustomFieldNames((prev) => [...prev, clean]);
    setCustomFieldDraft('');
  };

  const startCustomFormWorkflow = () => {
    const generatedFields: FormFieldDef[] = customFieldNames.map((name, i) => ({
      id: `custom_${i}`,
      customLabel: name,
      type: 'text',
      spellFriendly: true,
    }));
    setActiveFormTitle(t('form_create_new'));
    setFields(generatedFields);
    setCurrentIdx(0);
    setAnswers({});
    setDraftValue('');
    setAwaitingFieldConfirm(false);
    setWorkflow('collectingFields');
    speakPrompt(customFieldNames[0]);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectingFormVoice = async () => {
    const res = await askAndListen(t('forms_ask_which'), { forceSpeak: true });
    if (!mountedRef.current || !res.transcript) return;
    const lower = res.transcript.toLowerCase();
    if (/bank|address|வங்கி|ಬ್ಯಾಂಕ್|బ్యాంకు|बैंक/.test(lower)) return startTemplateForm('bank_address');
    if (/ration|member|ரேஷன்|ರೇಷನ್|రేషన్|राशन/.test(lower)) return startTemplateForm('ration_member');
    if (/pension|senior|ஓய்வூதிய|ಪಿಂಚಣಿ|పెన్షన్|पेंशन/.test(lower)) return startTemplateForm('senior_pension');
    if (/hospital|doctor|மருத்துவ|ಆಸ್ಪತ್ರೆ|ఆసుపత్రి|अस्पताल/.test(lower)) return startTemplateForm('hospital_reg');
    if (/loan|கடன்|ಸಾಲ|రుణ|ऋण/.test(lower)) return startTemplateForm('loan_enquiry');
    if (/new|create|புதிய|ಹೊಸ|కొత్త|नया/.test(lower)) {
      setWorkflow('creatingCustom');
      speakPrompt(t('forms_custom_prompt'));
      return;
    }
    if (/image|photo|upload|படம்|ಚಿತ್ರ|చిత్రం|छवि/.test(lower)) {
      setWorkflow('uploadingImage');
      return;
    }
    setAttempts((a) => a + 1);
  };

  return (
    <AppLayout pageTitle={t('forms_title')}>
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        <AlertBanner tone="info" message={t('forms_sample_banner')} className="no-print" />

        {workflow !== 'saved' && (
          <VoiceAssistant
            onSpeakAndListen={
              workflow === 'selectingForm'
                ? handleSelectingFormVoice
                : workflow === 'collectingFields'
                  ? handleFieldVoiceSpeak
                  : workflow === 'reviewingAnswers'
                    ? handleReviewVoiceCommand
                    : undefined
            }
            onRepeat={
              workflow === 'selectingForm'
                ? () => speakPrompt(t('forms_ask_which'), { forceSpeak: true })
                : workflow === 'collectingFields' && currentField
                  ? () => speakPrompt(getFieldLabel(currentField), { forceSpeak: true })
                  : workflow === 'reviewingAnswers'
                    ? readAllAnswersAloud
                    : undefined
            }
            onBack={() => {
              if (workflow === 'collectingFields' && currentIdx > 0) {
                const prevIdx = currentIdx - 1;
                setCurrentIdx(prevIdx);
                setDraftValue(answers[fields[prevIdx].id]?.value || '');
                setAwaitingFieldConfirm(false);
              } else {
                resetForms();
              }
            }}
            onCancel={resetForms}
            failedAttempts={attempts}
          />
        )}

        {/* 1. SELECTING FORM */}
        {workflow === 'selectingForm' && (
          <section className="space-y-6">
            <h2 className="text-2xl font-bold text-[#171526] dark:text-white">{t('forms_ask_which')}</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SAMPLE_FORM_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => startTemplateForm(tpl.id)}
                  className="min-h-[84px] rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-5 shadow-sm hover:border-[#FF704D] flex items-center gap-4 text-left cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] flex items-center justify-center shrink-0">
                    <FileText className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <span className="text-lg font-bold text-[#171526] dark:text-white">
                    {t(tpl.titleKey as TranslationKey)}
                  </span>
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  setWorkflow('creatingCustom');
                  speakPrompt(t('forms_custom_prompt'));
                }}
                className="min-h-[84px] rounded-3xl bg-[#F5F1FC] dark:bg-[#231942] border border-[#4B1F91]/25 p-5 hover:border-[#FF704D] flex items-center gap-4 text-left cursor-pointer"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#4B1F91] text-white flex items-center justify-center shrink-0">
                  <PlusCircle className="w-6 h-6" aria-hidden="true" />
                </div>
                <span className="text-lg font-bold text-[#4B1F91] dark:text-[#E5DBFF]">
                  {t('form_create_new')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setWorkflow('uploadingImage')}
                className="min-h-[84px] rounded-3xl bg-[#F5F1FC] dark:bg-[#231942] border border-[#4B1F91]/25 p-5 hover:border-[#FF704D] flex items-center gap-4 text-left cursor-pointer"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#4B1F91] text-white flex items-center justify-center shrink-0">
                  <ImagePlus className="w-6 h-6" aria-hidden="true" />
                </div>
                <span className="text-lg font-bold text-[#4B1F91] dark:text-[#E5DBFF]">
                  {t('form_upload_image')}
                </span>
              </button>
            </div>

            {savedForms.length > 0 && (
              <div className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-5 space-y-3">
                <h3 className="text-lg font-bold text-[#171526] dark:text-white">
                  {t('forms_saved_records_title')}
                </h3>
                <ul className="divide-y divide-[#4B1F91]/10 dark:divide-white/10">
                  {savedForms.slice(0, 5).map((rec) => (
                    <li key={rec.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-[#171526] dark:text-white">{rec.formTitle}</span>
                      <span className="text-[#68647B] dark:text-[#B9B3CF] tabular-nums">
                        {new Date(rec.savedAt).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* 2. COLLECTING FIELDS ONE BY ONE */}
        {workflow === 'collectingFields' && currentField && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-[#4B1F91] dark:text-[#D9C8FF]">{activeFormTitle}</h2>
              <span className="text-sm font-bold text-[#68647B] dark:text-[#C4BED9] tabular-nums">
                {t('forms_progress', { current: currentIdx + 1, total: fields.length })}
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-[#4B1F91]/15 overflow-hidden">
              <div
                className="h-full bg-[#4B1F91] transition-all duration-200"
                style={{ width: `${((currentIdx + 1) / fields.length) * 100}%` }}
              />
            </div>

            <FormField
              label={getFieldLabel(currentField)}
              value={draftValue}
              isOptional={currentField.optional}
              isNumeric={currentField.type === 'number'}
              spellFriendly={currentField.spellFriendly}
              spellMode={spellMode}
              onToggleSpellMode={() => setSpellMode((v) => !v)}
              onChange={(val) => {
                setDraftValue(val);
                setAwaitingFieldConfirm(false);
              }}
              onSpeakInput={handleFieldVoiceSpeak}
              onRepeatQuestion={() => speakPrompt(getFieldLabel(currentField), { forceSpeak: true })}
              onConfirmAnswer={() => {
                if (!draftValue.trim()) return;
                setAwaitingFieldConfirm(true);
                const spoken = currentField.type === 'number' ? digitsReadback(draftValue) : draftValue;
                speakPrompt(`${spoken}. ${t('forms_correct_question')}`);
              }}
              onEditFocus={() => setAwaitingFieldConfirm(false)}
              onBackField={
                currentIdx > 0
                  ? () => {
                      const prevIdx = currentIdx - 1;
                      setCurrentIdx(prevIdx);
                      setDraftValue(answers[fields[prevIdx].id]?.value || '');
                      setAwaitingFieldConfirm(false);
                    }
                  : undefined
              }
              onSkipField={
                currentField.optional
                  ? () => {
                      const nextAnswers = { ...answers, [currentField.id]: { value: '', skipped: true } };
                      setAnswers(nextAnswers);
                      moveToNextFieldOrReview(nextAnswers);
                    }
                  : undefined
              }
              voiceState={voiceState}
              awaitingConfirmation={awaitingFieldConfirm}
              onConfirmYes={confirmCurrentFieldYes}
              onConfirmNo={() => {
                setAwaitingFieldConfirm(false);
                speakPrompt(getFieldLabel(currentField), { forceSpeak: true });
              }}
            />
          </section>
        )}

        {/* 3. REVIEW PAGE */}
        {workflow === 'reviewingAnswers' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/15 dark:border-white/10 p-6 shadow-sm space-y-5 print-only-clean">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-[#171526] dark:text-white">{t('forms_review_title')}</h2>
                <p className="text-sm text-[#68647B] dark:text-[#C4BED9] mt-1">{activeFormTitle}</p>
              </div>
              <button
                type="button"
                onClick={readAllAnswersAloud}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-semibold inline-flex items-center gap-2 cursor-pointer no-print"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>{t('repeat')}</span>
              </button>
            </div>

            <p className="text-sm text-[#4B1F91] dark:text-[#D9C8FF] bg-[#F5F1FC] dark:bg-[#231942] rounded-xl px-4 py-2.5 no-print">
              {t('forms_review_say_change')}
            </p>

            <dl className="divide-y divide-[#4B1F91]/10 dark:divide-white/10">
              {fields.map((f, idx) => {
                const ans = answers[f.id];
                return (
                  <div key={f.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <dt className="text-sm font-semibold text-[#68647B] dark:text-[#B9B3CF]">
                        {getFieldLabel(f)}
                      </dt>
                      <dd className="text-lg font-bold text-[#171526] dark:text-white mt-0.5">
                        {ans?.skipped ? `(${t('skip')})` : ans?.value || '—'}
                      </dd>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentIdx(idx);
                        setDraftValue(ans?.value || '');
                        setAwaitingFieldConfirm(false);
                        setWorkflow('collectingFields');
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-semibold inline-flex items-center gap-1.5 cursor-pointer no-print"
                    >
                      <Edit3 className="w-4 h-4" aria-hidden="true" />
                      <span>{t('edit')}</span>
                    </button>
                  </div>
                );
              })}
            </dl>

            <div className="flex flex-wrap gap-3 pt-2 no-print">
              <button
                type="button"
                onClick={handleSaveForm}
                className="min-h-[52px] px-7 py-3 rounded-2xl bg-[#238653] hover:bg-[#1B6B42] text-white font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-5 h-5" aria-hidden="true" />
                <span>{t('forms_save_device')}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[52px] px-6 py-3 rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] text-white font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-5 h-5" aria-hidden="true" />
                <span>{t('forms_print_pdf')}</span>
              </button>
            </div>
          </section>
        )}

        {/* 4. SAVED SUCCESS */}
        {workflow === 'saved' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#238653]/50 p-6 shadow-sm space-y-5 print-only-clean">
            <AlertBanner tone="success" title={activeFormTitle} message={t('forms_saved_success')} />

            <dl className="divide-y divide-[#4B1F91]/10 dark:divide-white/10">
              {fields.map((f) => (
                <div key={f.id} className="py-2.5 flex justify-between gap-4">
                  <dt className="text-sm font-semibold text-[#68647B] dark:text-[#B9B3CF]">{getFieldLabel(f)}</dt>
                  <dd className="text-base font-bold text-[#171526] dark:text-white">
                    {answers[f.id]?.skipped ? `(${t('skip')})` : answers[f.id]?.value || '—'}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-wrap gap-3 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[50px] px-6 py-3 rounded-2xl bg-[#4B1F91] text-white font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-5 h-5" aria-hidden="true" />
                <span>{t('forms_print_pdf')}</span>
              </button>
              <button
                type="button"
                onClick={resetForms}
                className="min-h-[50px] px-6 py-3 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-bold cursor-pointer"
              >
                {t('done')}
              </button>
              <button
                type="button"
                onClick={goHome}
                className="min-h-[50px] px-6 py-3 rounded-2xl border border-[#4B1F91]/20 dark:border-white/20 font-bold cursor-pointer"
              >
                {t('home')}
              </button>
            </div>
          </section>
        )}

        {/* 5. CREATE NEW FORM */}
        {workflow === 'creatingCustom' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/15 dark:border-white/10 p-6 shadow-sm space-y-5">
            <h2 className="text-2xl font-bold text-[#171526] dark:text-white">{t('form_create_new')}</h2>
            <p className="text-base text-[#68647B] dark:text-[#C4BED9]">{t('forms_custom_prompt')}</p>

            {customLimitError && <AlertBanner tone="warning" message={t('forms_custom_limit')} />}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                addCustomField(customFieldDraft);
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                value={customFieldDraft}
                onChange={(e) => setCustomFieldDraft(e.target.value)}
                placeholder="e.g. Full Name, Phone, Address"
                className="flex-1 min-h-[50px] rounded-2xl border border-[#4B1F91]/25 dark:border-white/20 bg-[#FAF9FE] dark:bg-[#130E24] px-4 py-2.5 text-lg text-[#171526] dark:text-white"
              />
              <button
                type="submit"
                className="min-h-[50px] px-5 py-2.5 rounded-2xl bg-[#4B1F91] text-white font-bold cursor-pointer"
              >
                + Add ({customFieldNames.length}/8)
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await askAndListen(t('forms_custom_prompt'), { forceSpeak: true });
                  if (mountedRef.current && res.transcript) addCustomField(res.transcript);
                }}
                className="min-h-[50px] px-5 py-2.5 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-bold cursor-pointer"
              >
                {t('tap_to_speak')}
              </button>
            </form>

            {customFieldNames.length > 0 && (
              <ul className="space-y-2">
                {customFieldNames.map((name, i) => (
                  <li
                    key={`${name}-${i}`}
                    className="flex items-center justify-between rounded-2xl bg-[#F5F1FC] dark:bg-[#231942] px-4 py-3"
                  >
                    <span className="font-semibold text-[#171526] dark:text-white tabular-nums">
                      {i + 1}. {name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomLimitError(false);
                        setCustomFieldNames((prev) => prev.filter((_, idx) => idx !== i));
                      }}
                      aria-label={`Remove ${name}`}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center text-[#D93636] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              disabled={customFieldNames.length === 0}
              onClick={() => setWorkflow('confirmingCustomFields')}
              className="min-h-[52px] px-7 py-3 rounded-2xl bg-[#238653] hover:bg-[#1B6B42] disabled:opacity-40 text-white font-bold cursor-pointer"
            >
              {t('done')}
            </button>
          </section>
        )}

        {workflow === 'confirmingCustomFields' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border-2 border-[#FF704D] p-6 space-y-4">
            <h2 className="text-xl font-bold text-[#171526] dark:text-white">
              {t('forms_custom_confirm_list', { count: customFieldNames.length })}
            </h2>
            <ol className="list-decimal list-inside space-y-1 text-base font-medium text-[#171526] dark:text-[#E2DDF5]">
              {customFieldNames.map((name, i) => (
                <li key={i}>{name}</li>
              ))}
            </ol>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={startCustomFormWorkflow}
                className="min-h-[52px] px-7 py-3 rounded-2xl bg-[#238653] text-white font-bold cursor-pointer"
              >
                {t('yes')}
              </button>
              <button
                type="button"
                onClick={() => setWorkflow('creatingCustom')}
                className="min-h-[52px] px-6 py-3 rounded-2xl border border-[#4B1F91]/25 font-bold cursor-pointer"
              >
                {t('edit')}
              </button>
            </div>
          </section>
        )}

        {/* 6. UPLOAD IMAGE */}
        {workflow === 'uploadingImage' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/15 dark:border-white/10 p-6 shadow-sm space-y-5">
            <h2 className="text-2xl font-bold text-[#171526] dark:text-white">{t('form_upload_image')}</h2>
            <AlertBanner tone="info" message={t('forms_upload_coming_later')} />
            <p className="text-base text-[#68647B] dark:text-[#C4BED9]">{t('forms_upload_instruction')}</p>

            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="block w-full text-sm text-[#171526] dark:text-white file:mr-4 file:py-3 file:px-5 file:rounded-2xl file:border-0 file:font-bold file:bg-[#4B1F91] file:text-white cursor-pointer"
            />

            {uploadedPreviewUrl && (
              <div className="rounded-2xl border border-[#4B1F91]/15 p-3 bg-[#FAF9FE] dark:bg-[#130E24]">
                <img
                  src={uploadedPreviewUrl}
                  alt="Uploaded sample form preview"
                  className="max-h-72 mx-auto rounded-xl object-contain"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={uploadFieldLabel}
                onChange={(e) => setUploadFieldLabel(e.target.value)}
                placeholder="Field name (e.g. Name)"
                className="min-h-[48px] rounded-2xl border border-[#4B1F91]/25 dark:border-white/20 bg-[#FAF9FE] dark:bg-[#130E24] px-4 py-2 text-[#171526] dark:text-white"
              />
              <input
                type="text"
                value={uploadFieldValue}
                onChange={(e) => setUploadFieldValue(e.target.value)}
                placeholder="Answer"
                className="min-h-[48px] rounded-2xl border border-[#4B1F91]/25 dark:border-white/20 bg-[#FAF9FE] dark:bg-[#130E24] px-4 py-2 text-[#171526] dark:text-white"
              />
            </div>

            <button
              type="button"
              disabled={!uploadFieldLabel.trim() || !uploadFieldValue.trim()}
              onClick={() => {
                setUploadedEntries((prev) => [
                  ...prev,
                  { label: uploadFieldLabel.trim(), value: uploadFieldValue.trim() },
                ]);
                setUploadFieldLabel('');
                setUploadFieldValue('');
              }}
              className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#4B1F91] disabled:opacity-40 text-white font-bold cursor-pointer"
            >
              + Add Entry
            </button>

            {uploadedEntries.length > 0 && (
              <div className="space-y-3 pt-2">
                <ul className="divide-y divide-[#4B1F91]/10 dark:divide-white/10">
                  {uploadedEntries.map((item, idx) => (
                    <li key={idx} className="py-2 flex justify-between gap-3">
                      <span className="font-semibold text-[#68647B] dark:text-[#B9B3CF]">{item.label}</span>
                      <span className="font-bold text-[#171526] dark:text-white">{item.value}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => {
                    persistSavedForm({
                      formTitle: t('form_upload_image'),
                      fields: uploadedEntries,
                    });
                    addHistoryEntry({
                      category: 'form',
                      title: t('form_upload_image'),
                      status: 'Saved',
                    });
                    setActiveFormTitle(t('form_upload_image'));
                    setFields(
                      uploadedEntries.map((e, i) => ({ id: `img_${i}`, customLabel: e.label, type: 'text' }))
                    );
                    const mapped: Record<string, FieldAnswer> = {};
                    uploadedEntries.forEach((e, i) => {
                      mapped[`img_${i}`] = { value: e.value };
                    });
                    setAnswers(mapped);
                    setWorkflow('saved');
                  }}
                  className="min-h-[50px] px-6 py-3 rounded-2xl bg-[#238653] text-white font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                  <span>{t('forms_save_device')}</span>
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </AppLayout>
  );
};
