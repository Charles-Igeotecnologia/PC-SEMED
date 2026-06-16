/**
 * Open Location Code (Plus Code) - Implementação Compacta e Robusta (100% Offline)
 * 
 * Esta biblioteca implementa a especificação oficial da Google para codificação
 * e decodificação de Plus Codes (Open Location Codes) de 10 caracteres.
 */

const OpenLocationCode = (() => {
  const ALPHABET = '23456789CFGHJMPQRVWX';
  const SEPARATOR = '+';
  const SEPARATOR_POSITION = 8;
  
  // Resoluções em graus para cada par de dígitos
  const RESOLUTIONS = [20.0, 1.0, 0.05, 0.0025, 0.000125];

  /**
   * Normaliza a latitude para ficar no intervalo [-90, 90]
   */
  function clipLatitude(lat) {
    return Math.min(90, Math.max(-90, lat));
  }

  /**
   * Normaliza a longitude para ficar no intervalo [-180, 180]
   */
  function normalizeLongitude(lng) {
    while (lng < -180) lng += 360;
    while (lng >= 180) lng -= 360;
    return lng;
  }

  /**
   * Codifica latitude e longitude em um Plus Code completo de 10 caracteres.
   * 
   * @param {number} latitude Coordenada Y
   * @param {number} longitude Coordenada X
   * @returns {string} Plus Code de 10 caracteres (ex: 678XVXPM+98)
   */
  function encode(latitude, longitude) {
    latitude = clipLatitude(latitude);
    longitude = normalizeLongitude(longitude);

    // Ajuste de valores limítrofes
    if (latitude === 90) latitude = 89.999999;

    let latVal = latitude + 90;
    let lngVal = longitude + 180;

    let code = '';

    for (let i = 0; i < 5; i++) {
      const res = RESOLUTIONS[i];
      
      const latDigitIndex = Math.floor(latVal / res);
      latVal -= latDigitIndex * res;

      const lngDigitIndex = Math.floor(lngVal / res);
      lngVal -= lngDigitIndex * res;

      code += ALPHABET[latDigitIndex] + ALPHABET[lngDigitIndex];

      if (code.length === SEPARATOR_POSITION) {
        code += SEPARATOR;
      }
    }

    return code;
  }

  /**
   * Decodifica um Plus Code completo em coordenadas geográficas centrais e sua margem de erro.
   * 
   * @param {string} code Plus Code a ser decodificado
   * @returns {object|null} Coordenadas decodificadas {latitude, longitude, latitudeError, longitudeError}
   */
  function decode(code) {
    if (!isValid(code)) return null;

    // Remove o separador '+' e limpa espaços
    const cleanCode = code.replace(SEPARATOR, '').toUpperCase().trim();
    
    let latVal = 0;
    let lngVal = 0;

    for (let i = 0; i < 5; i++) {
      const res = RESOLUTIONS[i];
      const latChar = cleanCode[i * 2];
      const lngChar = cleanCode[i * 2 + 1];

      const latDigitIndex = ALPHABET.indexOf(latChar);
      const lngDigitIndex = ALPHABET.indexOf(lngChar);

      latVal += latDigitIndex * res;
      lngVal += lngDigitIndex * res;
    }

    // Calcula o centro do bloco (adiciona metade da resolução do último par)
    const lastRes = RESOLUTIONS[4];
    const latitude = latVal - 90 + (lastRes / 2);
    const longitude = lngVal - 180 + (lastRes / 2);

    return {
      latitude: parseFloat(latitude.toFixed(7)),
      longitude: parseFloat(longitude.toFixed(7)),
      latitudeError: lastRes / 2,
      longitudeError: lastRes / 2
    };
  }

  /**
   * Valida se uma string é um Plus Code de 10 caracteres sintaticamente correto.
   * 
   * @param {string} code Código a ser validado
   * @returns {boolean} True se válido, False caso contrário
   */
  function isValid(code) {
    if (!code || typeof code !== 'string') return false;
    
    const clean = code.toUpperCase().trim();
    
    // Deve ter exatamente 11 caracteres (10 dígitos + 1 separador)
    if (clean.length !== 11) return false;
    
    // O sinal '+' deve estar na posição index 8 (9º caractere)
    if (clean[SEPARATOR_POSITION] !== SEPARATOR) return false;

    // Deve ter apenas caracteres do alfabeto OLC
    for (let i = 0; i < clean.length; i++) {
      if (i === SEPARATOR_POSITION) continue;
      if (ALPHABET.indexOf(clean[i]) === -1) return false;
    }

    return true;
  }

  return {
    encode,
    decode,
    isValid
  };
})();

// Exporta para uso modular (ES6) ou escopo global
if (typeof module !== 'undefined' && module.exports) {
  module.exports = OpenLocationCode;
} else {
  window.OpenLocationCode = OpenLocationCode;
}
