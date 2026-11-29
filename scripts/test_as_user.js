import { chromium } from 'playwright';

async function testAsUser() {
  console.log('Lanzando navegador Chromium local como usuario...');
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
  });
  const context = await browser.newContext();
  const page = await context.newPage();

  page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('BROWSER ERROR:', err.message));

  console.log('Navegando a https://botarca.onrender.com ...');
  await page.goto('https://botarca.onrender.com', { waitUntil: 'networkidle' });

  // 1. Ver qué hay en pantalla
  const isLoginVisible = await page.locator('#loginOverlay').isVisible();
  console.log('¿Está visible el login modal (#loginOverlay)?', isLoginVisible);

  if (isLoginVisible) {
    console.log('Iniciando sesión con usuario admin...');
    await page.fill('#loginUsername', 'admin');
    await page.fill('#loginPassword', 'cambiar_esta_clave_al_iniciar_123');
    await page.click('#btnLogin');
    await page.waitForTimeout(3000);
    console.log('¿Sigue visible el login modal?', await page.locator('#loginOverlay').isVisible());
  }

  // 2. Verificar el selector de cuentas en el header
  const headerSelect = page.locator('#headerAccountSelect');
  console.log('Valor actual del selector de cuenta:', await headerSelect.inputValue());
  console.log('Texto del selector:', await headerSelect.innerText());

  // 3. Verificar el botón Test ARCA
  const btnTestArca = page.locator('#btnTestArca');
  console.log('¿Existe #btnTestArca?', (await btnTestArca.count()) > 0);
  console.log('¿Está visible #btnTestArca?', await btnTestArca.isVisible());

  // 4. Hacer clic en Test ARCA como el usuario
  console.log('Haciendo clic en Test ARCA...');
  await btnTestArca.click();

  // Esperar 3 segundos y ver estado del botón y toasts
  await page.waitForTimeout(3000);
  console.log('Texto del botón después de click:', await btnTestArca.innerText());
  console.log('Toast visible inmediato:', await page.locator('#toastContainer').innerText().catch(() => 'no toast'));

  // 5. Esperar a que termine la prueba (hasta 120 seg)
  for (let i = 0; i < 15; i++) {
    await page.waitForTimeout(10000);
    const toast = await page.locator('#toastContainer').innerText().catch(() => '');
    const cleanToast = toast.replace(/\r?\n+/g, ' ');
    const btnText = await btnTestArca.innerText();
    console.log(`[Seg ${(i+1)*10}] BtnText: ${btnText} | Toasts: ${cleanToast}`);
    if (cleanToast.includes('Exitosa') || cleanToast.includes('Fallo') || cleanToast.includes('Error')) {
      console.log('¡Resultado final detectado en UI!');
      break;
    }
  }

  await page.screenshot({ path: 'test_user_screenshot.png' });
  console.log('Captura guardada en test_user_screenshot.png');

  await browser.close();
}

testAsUser().catch(console.error);
