const UUID_SERVICO = '19b10010-e8f2-537e-4f6c-d104768a1214';
const UUID_CARAC_LED = '19b10011-e8f2-537e-4f6c-d104768a1214';

let dispositivo = null;
let servidorGatt = null;
let caractLed = null;

const botaoConectar = document.getElementById('btnConnect');
const botaoLigar = document.getElementById('btnOn');
const botaoDesligar = document.getElementById('btnOff');
const rotuloStatus = document.getElementById('status');

function ajustarUIConectado(conectado, nome = '') {
  botaoConectar.textContent = conectado ? 'Desconectar' : 'Conectar';
  botaoLigar.disabled = !conectado;
  botaoDesligar.disabled = !conectado;
  rotuloStatus.textContent = conectado ? `Conectado${nome ? ' a ' + nome : ''}` : 'Desconectado';
}

function exigirWebBluetooth() {
  if (!('bluetooth' in navigator)) {
    alert('Este navegador não suporta Web Bluetooth. Use Chrome/Edge em HTTPS ou localhost.');
    throw new Error('Web Bluetooth não suportado');
  }
}

async function conectarOuDesconectar() {
  if (dispositivo?.gatt?.connected) {
    try { dispositivo.gatt.disconnect(); } catch {}
    aoDesconectar();
    return;
  }
  exigirWebBluetooth();
  try {
    dispositivo = await navigator.bluetooth.requestDevice({
      filters: [{ namePrefix: 'ESP32_LED_' }],
      optionalServices: [UUID_SERVICO]
    });
    dispositivo.addEventListener('gattserverdisconnected', aoDesconectar);
    servidorGatt = await dispositivo.gatt.connect();
    const servico = await servidorGatt.getPrimaryService(UUID_SERVICO);
    caractLed = await servico.getCharacteristic(UUID_CARAC_LED);
    ajustarUIConectado(true, dispositivo.name || '');
  } catch (erro) {
    console.error('Falha ao conectar:', erro);
    aoDesconectar();
  }
}

function aoDesconectar() {
  ajustarUIConectado(false);
  dispositivo = null;
  servidorGatt = null;
  caractLed = null;
}

async function escreverLed(ligar) {
  if (!caractLed) return;
  const dados = new Uint8Array([ligar ? 1 : 0]);
  try {
    if ('writeValueWithResponse' in caractLed) {
      await caractLed.writeValueWithResponse(dados);
    } else if ('writeValue' in caractLed) {
      await caractLed.writeValue(dados);
    } else if ('writeValueWithoutResponse' in caractLed) {
      await caractLed.writeValueWithoutResponse(dados);
    } else {
      throw new Error('Método de escrita não suportado neste navegador.');
    }
  } catch (e) {
    console.error('Falha na escrita (WRITE):', e);
  }
}

botaoConectar.addEventListener('click', conectarOuDesconectar);
botaoLigar.addEventListener('click', () => escreverLed(true));
botaoDesligar.addEventListener('click', () => escreverLed(false));

ajustarUIConectado(false);