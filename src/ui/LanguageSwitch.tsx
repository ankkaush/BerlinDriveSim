import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../i18n/language';

export function LanguageSwitch() {
  const { t, i18n } = useTranslation();
  return (
    <div role="group" aria-label={t('language.label')} className="flex overflow-hidden rounded-md border border-white/20">
      {LANGUAGES.map((language) => (
        <button
          key={language}
          type="button"
          lang={language}
          aria-pressed={i18n.language === language}
          onClick={() => void i18n.changeLanguage(language)}
          className="px-3 py-1 text-sm font-medium uppercase text-white/70 hover:bg-white/10 aria-pressed:bg-white aria-pressed:text-slate-900"
        >
          {language}
        </button>
      ))}
    </div>
  );
}
