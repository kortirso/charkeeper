import { createMemo, createSignal, Show } from 'solid-js';

import { Logo } from '../../assets';
import { Button, Input, Select } from '../../components';
import { useAppLocale, useAppState } from '../../context';
import { localize, performResponse, writeToCache } from '../../helpers';
import { authenticateRequest } from './api';

const TRANSLATION = {
  en: {
    region: 'Server region',
    regionHelp: 'Each server has its own accounts and characters.',
    username: 'Username',
    password: 'Password',
    confirmation: 'Confirm password',
    signIn: 'Sign in',
    signUp: 'Create account',
    haveAccount: 'I already have an account',
    failed: 'Could not connect to the server. Try again.'
  },
  ru: {
    region: 'Регион сервера',
    regionHelp: 'На каждом сервере свои аккаунты и персонажи.',
    username: 'Имя пользователя',
    password: 'Пароль',
    confirmation: 'Повторите пароль',
    signIn: 'Войти',
    signUp: 'Создать аккаунт',
    haveAccount: 'У меня уже есть аккаунт',
    failed: 'Не удалось подключиться к серверу. Попробуйте ещё раз.'
  },
  es: {
    region: 'Región del servidor',
    regionHelp: 'Cada servidor tiene sus propias cuentas y personajes.',
    username: 'Nombre de usuario',
    password: 'Contraseña',
    confirmation: 'Confirmar contraseña',
    signIn: 'Iniciar sesión',
    signUp: 'Crear cuenta',
    haveAccount: 'Ya tengo una cuenta',
    failed: 'No se pudo conectar al servidor. Inténtalo de nuevo.'
  }
};

const SERVERS = {
  'charkeeper.org': 'EU · charkeeper.org',
  'charkeeper.ru': 'RU · charkeeper.ru'
};

export const LoginForm = () => {
  const [signup, setSignup] = createSignal(false);
  const [pending, setPending] = createSignal(false);
  const [error, setError] = createSignal();

  const [appState, { changeUserInfo, setAccessToken }] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const [host, setHost] = createSignal(appState.rootHost);

  const submit = async (event) => {
    event.preventDefault();
    if (pending()) return;

    const user = Object.fromEntries(new FormData(event.currentTarget));
    const rootHost = host();
    const failureMessage = i18n().failed;
    setPending(true);
    setError(undefined);
    try {
      const saved = await writeToCache('CharKeeperHost', rootHost);
      if (saved === null) return setError(failureMessage);

      const result = await authenticateRequest(signup(), user);
      performResponse(
        result,
        function() {
          if (!result.access_token) return setError(failureMessage);

          changeUserInfo({ rootHost });
          setAccessToken(result.access_token);
        },
        function() {
          setError('status' in result ? failureMessage : result.errors_list?.join(' ') || failureMessage)
        }
      );
    } finally {
      setPending(false);
    }
  };

  const toggleMode = () => {
    setSignup(!signup());
    setError(undefined);
  };

  return (
    <div class="session-layout">
      <form class="session-panel" onSubmit={submit}>
        <h1 class="session-heading"><Logo size={36} />CharKeeper</h1>
        <div>
          <Select label={i18n().region} value={host()} options={SERVERS} disabled={pending()} onSelect={setHost} />
          <p class="session-hint">{i18n().regionHelp}</p>
        </div>
        <Input label={i18n().username} name="username" autocomplete="username" autocapitalize="none" disabled={pending()} required />
        <Input
          label={i18n().password}
          name="password"
          type="password"
          autocomplete={signup() ? 'new-password' : 'current-password'}
          disabled={pending()}
          required
        />
        <Show when={signup()}>
          <Input
            label={i18n().confirmation}
            name="password_confirmation"
            type="password"
            autocomplete="new-password"
            disabled={pending()}
            required
          />
        </Show>
        <Show when={error()}><p class="form-error" role="alert">{error()}</p></Show>
        <Button type="submit" disabled={pending()}>{signup() ? i18n().signUp : i18n().signIn}</Button>
        <Button variant="secondary" disabled={pending()} onClick={toggleMode}>
          {signup() ? i18n().haveAccount : i18n().signUp}
        </Button>
      </form>
    </div>
  );
};
