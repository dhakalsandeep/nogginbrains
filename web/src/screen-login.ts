import { clear, el, go, showToast } from './render.js';
import { setState } from './state.js';
import { Auth } from './api.js';

type Mode = 'login' | 'register';

export function renderLoginScreen(root: HTMLElement, initialMode: Mode = 'login'): void {
  clear(root);
  let mode: Mode = initialMode;
  let busy = false;

  const draw = (): void => {
    clear(root);
    root.append(
      el(`
      <section class="screen active auth-screen">
        <div class="paper-bg"></div>
        <div class="bg-shapes">
          <div class="shape shape-1"></div>
          <div class="shape shape-2"></div>
        </div>
        <div class="content auth-content">
          <button id="back-btn" class="btn-icon">← Back</button>
          <h1 class="title auth-title">${mode === 'login' ? 'Welcome back' : 'Create an account'}</h1>
          <p class="auth-subtitle">${mode === 'login' ? 'Sign in to track your progress' : "It's free. Just an email and a password."}</p>

          <form id="auth-form" class="auth-form" autocomplete="on">
            ${
              mode === 'register'
                ? `<label>
                     <span>Display name</span>
                     <input name="display_name" required minlength="2" maxlength="50" placeholder="Nog" />
                   </label>`
                : ''
            }
            <label>
              <span>Email</span>
              <input name="email" type="email" required autocomplete="email" placeholder="you@brain.test" />
            </label>
            <label>
              <span>Password</span>
              <input name="password" type="password" required minlength="8" autocomplete="${
                mode === 'login' ? 'current-password' : 'new-password'
              }" />
            </label>
            <button type="submit" class="btn btn-primary" ${busy ? 'disabled' : ''}>
              ${busy ? 'Working…' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <div class="auth-divider"><span>or</span></div>

          <div class="auth-oauth">
            <a class="btn btn-secondary" href="${Auth.googleUrl()}">Continue with Google</a>
            <a class="btn btn-secondary" href="${Auth.githubUrl()}">Continue with GitHub</a>
          </div>

          <p class="auth-switch">
            ${
              mode === 'login'
                ? `New here? <a href="#" data-switch="register">Create an account</a>`
                : `Have an account? <a href="#" data-switch="login">Sign in</a>`
            }
          </p>
        </div>
      </section>
    `),
    );

    root.querySelector('#back-btn')?.addEventListener('click', () => go('/'));
    root.querySelector('#auth-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.currentTarget as HTMLFormElement;
      const data = new FormData(form);
      void submit({
        email: String(data.get('email') ?? ''),
        password: String(data.get('password') ?? ''),
        display_name: String(data.get('display_name') ?? ''),
      });
    });
    root.querySelectorAll<HTMLAnchorElement>('[data-switch]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const next = a.getAttribute('data-switch') as Mode;
        mode = next;
        draw();
      });
    });
  };

  const submit = async (input: { email: string; password: string; display_name: string }): Promise<void> => {
    if (busy) return;
    busy = true;
    draw();
    try {
      const { user } =
        mode === 'register'
          ? await Auth.register({ email: input.email, password: input.password, display_name: input.display_name })
          : await Auth.login({ email: input.email, password: input.password });
      setState({ user });
      showToast(mode === 'register' ? `Welcome, ${user.display_name}!` : 'Signed in');
      go('/');
    } catch (err) {
      busy = false;
      draw();
      showToast((err as Error).message || 'Sign-in failed');
    }
  };

  draw();
}
