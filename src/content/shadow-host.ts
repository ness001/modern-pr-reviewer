import { DRAWER_STYLES } from './styles';

const HOST_ID = 'modern-pr-reviewer-shadow-host';

export function ensureShadowMount(): HTMLDivElement {
  let host = document.getElementById(HOST_ID);
  if (!host) {
    host = document.createElement('div');
    host.id = HOST_ID;
    document.body.appendChild(host);
  }

  const shadow = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
  let style = shadow.getElementById('mpr-style') as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement('style');
    style.id = 'mpr-style';
    shadow.appendChild(style);
  }
  style.textContent = DRAWER_STYLES;

  let mount = shadow.getElementById('mpr-mount') as HTMLDivElement | null;
  if (!mount) {
    mount = document.createElement('div');
    mount.id = 'mpr-mount';
    shadow.appendChild(mount);
  }

  return mount;
}
