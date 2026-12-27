import { LanguageLinks } from '@/components/LanguageLinks';
import { LOCALE_KEY } from '@/i18n/locale-key';
import { defaultLocale, locales, pickLocale } from '@/i18n/locales';

/**
 * `/` envoie vers la langue déjà choisie, sinon vers celle du navigateur.
 * Les paramètres de campagne sont gardés, et le domaine d'origine passe dans `ref`.
 */
const script = `(function(){var saved=null;try{saved=localStorage.getItem(${JSON.stringify(LOCALE_KEY)})}catch(e){}
var pick=${pickLocale.toString()};
var to=pick(saved,navigator.languages||[navigator.language||''],${JSON.stringify(locales)},${JSON.stringify(defaultLocale)});
var q=new URLSearchParams(location.search);
try{var h=new URL(document.referrer).host;if(h&&h!==location.host&&!q.has('ref'))q.set('ref',h)}catch(e){}
var s=q.toString();location.replace('/'+to+'/'+(s?'?'+s:'')+location.hash)})()`;

export default function Root() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: script }} />
      <LanguageLinks />
    </>
  );
}
