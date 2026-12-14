import { useLang } from "../../i18n";

export default function Footer() {
  const { t } = useLang();
  return <footer className="footer mono">{t.footer}</footer>;
}
