import { errorMessage, useLang } from "../../i18n";

export default function ErrorText({ error, prefix }: { error: unknown; prefix?: string }) {
  const { t } = useLang();
  if (!error) return null;
  return (
    <p className="error" role="alert">
      {prefix ? `${prefix}: ` : ""}
      {errorMessage(error, t)}
    </p>
  );
}
