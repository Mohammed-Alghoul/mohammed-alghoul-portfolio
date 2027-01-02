import bundledProjects from '../data/projects.json';
import { parseProjects, projectFields, type PortfolioProject } from '../data/project-schema';

const endpoint = 'https://api.github.com/repos/Mohammed-Alghoul/mohammed-alghoul-portfolio/contents/src/data/projects.json';
const apiHeaders = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
};

const picker = document.querySelector<HTMLSelectElement>('#project-picker')!;
const form = document.querySelector<HTMLFormElement>('#project-editor')!;
const fields = document.querySelector<HTMLFieldSetElement>('#editor-fields')!;
const add = document.querySelector<HTMLButtonElement>('#add-project')!;
const reload = document.querySelector<HTMLButtonElement>('#reload-projects')!;
const token = document.querySelector<HTMLInputElement>('#github-token')!;
const tokenLabel = document.querySelector<HTMLElement>('#github-token-label')!;
const saveButton = document.querySelector<HTMLButtonElement>('#save-project')!;
const status = document.querySelector<HTMLElement>('#editor-status')!;
const saveStatus = document.querySelector<HTMLElement>('#save-status')!;

const input = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
const cover = form.elements.namedItem('image') as HTMLSelectElement;
const value = (name: string) => input(name).value.trim();

let projects: PortfolioProject[] = [];
let sourceSha = '';
let editing: string | null = null;
let dirty = false;

function refreshPicker() {
  picker.replaceChildren(
    new Option('اختر مشروعًا', ''),
    ...projects.map((project) => new Option(project.name, project.slug)),
  );
  picker.value = editing ?? '';
}

function editProject(project?: PortfolioProject) {
  form.reset();
  token.value = '';
  editing = project?.slug ?? null;
  dirty = false;
  saveStatus.textContent = '';
  picker.value = editing ?? '';
  form.hidden = false;

  input('slug').readOnly = Boolean(project);
  input('slug').value = project?.slug ?? '';
  input('name').value = project?.name ?? '';
  input('status').value = project?.status ?? 'building';
  input('featured').checked = project?.featured ?? false;
  input('stack').value = project?.stack.join(', ') ?? '';

  const image = project?.image ?? '/og-cover.svg';
  if (![...cover.options].some((option) => option.value === image)) {
    cover.add(new Option(image, image));
  }
  cover.value = image;

  for (const [field] of projectFields) {
    input(`${field}.ar`).value = project?.[field].ar ?? '';
    input(`${field}.en`).value = project?.[field].en ?? '';
  }
}

function discardConfirmed() {
  return !dirty || window.confirm('عند الانتقال سيُفقد التعديل الذي لم تحفظه. هل تريد المتابعة؟');
}

async function loadProjects() {
  picker.disabled = true;
  add.disabled = true;
  reload.hidden = true;
  status.textContent = 'جارٍ تحميل المشاريع…';
  try {
    const response = await fetch(`${endpoint}?ref=main`, { headers: apiHeaders, cache: 'no-store' });
    if (response.status === 404) {
      projects = parseProjects(bundledProjects);
      status.textContent = 'هذه بيانات المعاينة. يتاح الحفظ بعد رفع التحديث إلى المستودع.';
      saveButton.disabled = true;
      tokenLabel.hidden = true;
      token.disabled = true;
    } else {
      if (!response.ok) throw new Error('GitHub read failed');
      const file = await response.json();
      const bytes = Uint8Array.from(atob(file.content), (character) => character.charCodeAt(0));
      projects = parseProjects(JSON.parse(new TextDecoder().decode(bytes)));
      sourceSha = file.sha;
      status.textContent = '';
    }
    editing = null;
    refreshPicker();
    picker.disabled = false;
    add.disabled = false;
  } catch {
    status.textContent = 'تعذّر تحميل المشاريع من GitHub. تحقق من الاتصال وحاول مرة أخرى.';
    reload.hidden = false;
  }
}

reload.addEventListener('click', loadProjects);
form.addEventListener('input', (event) => { if (event.target !== token) dirty = true; });
picker.addEventListener('change', () => {
  if (!discardConfirmed()) {
    picker.value = editing ?? '';
    return;
  }
  if (!picker.value) {
    editing = null;
    dirty = false;
    form.hidden = true;
    token.value = '';
    return;
  }
  editProject(projects.find((project) => project.slug === picker.value));
});
add.addEventListener('click', () => {
  if (!discardConfirmed()) return;
  editProject();
  input('name').focus();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!sourceSha) return;
  const slug = value('slug');
  const existing = projects.find((project) => project.slug === editing);
  if (!existing && projects.some((project) => project.slug === slug)) {
    saveStatus.textContent = 'هذا المعرّف مستخدم. اختر معرّف رابط مختلفًا.';
    return;
  }

  const nextNumber = Math.max(0, ...projects.map((project) => Number(project.number))) + 1;
  const localized = Object.fromEntries(projectFields.map(([key]) => [
    key, { ar: value(`${key}.ar`), en: value(`${key}.en`) },
  ]));
  const updated = {
    ...existing,
    slug,
    number: existing?.number ?? String(nextNumber).padStart(2, '0'),
    name: value('name'),
    status: value('status'),
    image: cover.value,
    featured: input('featured').checked,
    stack: value('stack').split(/[,،]/).map((item) => item.trim()).filter(Boolean),
    ...localized,
  };
  let next: PortfolioProject[];
  try {
    next = parseProjects(existing
      ? projects.map((project) => project === existing ? updated : project)
      : [...projects, updated]);
  } catch {
    saveStatus.textContent = 'تحقق من المعرّف والتقنيات والحقول المطلوبة باللغتين.';
    return;
  }

  const bytes = new TextEncoder().encode(JSON.stringify(next, null, 2) + '\n');
  const payload = {
    branch: 'main',
    sha: sourceSha,
    message: `Update portfolio project: ${slug}`,
    content: btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')),
  };
  const authorization = `Bearer ${token.value.trim()}`;

  fields.disabled = picker.disabled = add.disabled = true;
  token.value = '';
  saveStatus.textContent = 'جارٍ الحفظ…';

  try {
    const response = await fetch(endpoint, {
      method: 'PUT',
      credentials: 'omit',
      redirect: 'error',
      headers: { ...apiHeaders, Authorization: authorization, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (response.status === 409) {
      saveStatus.textContent = 'تغيّر ملف المشاريع في GitHub. احتفظ بنسخة من تعديلاتك ثم حدّث الصفحة قبل المحاولة مرة أخرى.';
      return;
    }
    if (!response.ok) {
      saveStatus.textContent = 'تعذّر الحفظ. تحقق من صلاحية الرمز وإمكانية الكتابة على فرع main.';
      return;
    }

    const result = await response.json();
    sourceSha = result.content.sha;
    projects = next;
    editing = slug;
    input('slug').readOnly = true;
    dirty = false;
    refreshPicker();
    saveStatus.textContent = 'حُفظ المشروع في GitHub. افتح صفحة النشر لتحديث المعرض.';
  } catch {
    saveStatus.textContent = 'لم يصل تأكيد الحفظ. تحقق من ملف المشاريع في GitHub قبل إعادة المحاولة.';
  } finally {
    fields.disabled = picker.disabled = add.disabled = false;
  }
});

void loadProjects();
