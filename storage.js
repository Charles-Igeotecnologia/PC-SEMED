/**
 * Gerenciador de Armazenamento Local (IndexedDB)
 * 
 * Fornece uma API baseada em Promises nativas para salvar, ler, atualizar e excluir
 * cadastros diretamente no IndexedDB do navegador, garantindo operação offline.
 */

const RuralStorage = (() => {
  const DB_NAME = 'EnderecamentoRuralDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'cadastros';

  let dbInstance = null;

  /**
   * Inicializa o banco de dados IndexedDB
   * @returns {Promise<IDBDatabase>}
   */
  function init() {
    return new Promise((resolve, reject) => {
      if (dbInstance) {
        return resolve(dbInstance);
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          // Índices para buscas rápidas
          store.createIndex('tipo', 'tipo', { unique: false });
          store.createIndex('sincronizado', 'sincronizado', { unique: false });
          store.createIndex('dataCadastro', 'dataCadastro', { unique: false });
        }
      };

      request.onsuccess = (event) => {
        dbInstance = event.target.result;
        resolve(dbInstance);
      };

      request.onerror = (event) => {
        console.error('Erro ao abrir IndexedDB:', event.target.error);
        reject(event.target.error);
      };
    });
  }

  /**
   * Executa uma transação de leitura/escrita no ObjectStore de cadastros
   * @param {string} mode 'readonly' ou 'readwrite'
   * @param {function} callback
   * @returns {Promise<any>}
   */
  async function performTransaction(mode, callback) {
    const db = await init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, mode);
      const store = transaction.objectStore(transaction.objectStoreNames[0]);
      
      let result = null;
      
      // Executa a operação do callback que retorna uma requisição IDB
      try {
        const request = callback(store);
        if (request) {
          request.onsuccess = (event) => {
            result = event.target.result;
          };
        }
      } catch (err) {
        reject(err);
      }

      transaction.oncomplete = () => {
        resolve(result);
      };

      transaction.onerror = (event) => {
        reject(event.target.error);
      };
    });
  }

  /**
   * Salva ou atualiza um cadastro localmente.
   * @param {object} cadastro Dados do local
   * @returns {Promise<string>} O ID do cadastro salvo
   */
  async function salvar(cadastro) {
    if (!cadastro.id) {
      cadastro.id = crypto.randomUUID ? crypto.randomUUID() : 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
    
    // Assegura valores padrão
    cadastro.dataCadastro = cadastro.dataCadastro || new Date().toISOString();
    cadastro.sincronizado = cadastro.sincronizado !== undefined ? cadastro.sincronizado : false;

    await performTransaction('readwrite', (store) => {
      return store.put(cadastro);
    });
    
    return cadastro.id;
  }

  /**
   * Retorna todos os cadastros locais ordenados pela data de cadastro (mais recente primeiro)
   * @returns {Promise<Array<object>>}
   */
  async function listarTodos() {
    const todos = await performTransaction('readonly', (store) => {
      return store.getAll();
    });

    // Ordenar decrescente por data de cadastro
    return todos.sort((a, b) => new Date(b.dataCadastro) - new Date(a.dataCadastro));
  }

  /**
   * Obtém um cadastro específico pelo ID
   * @param {string} id 
   * @returns {Promise<object|null>}
   */
  async function obterPorId(id) {
    return await performTransaction('readonly', (store) => {
      return store.get(id);
    });
  }

  /**
   * Exclui um cadastro do banco de dados local
   * @param {string} id ID do registro
   * @returns {Promise<void>}
   */
  async function excluir(id) {
    await performTransaction('readwrite', (store) => {
      return store.delete(id);
    });
  }

  /**
   * Sincroniza (marca como sincronizado) uma lista de IDs
   * @param {Array<string>} ids 
   * @returns {Promise<void>}
   */
  async function marcarComoSincronizados(ids) {
    const db = await init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      ids.forEach(id => {
        const getReq = store.get(id);
        getReq.onsuccess = (e) => {
          const data = e.target.result;
          if (data) {
            data.sincronizado = true;
            store.put(data);
          }
        };
      });

      transaction.oncomplete = () => resolve();
      transaction.onerror = (e) => reject(e.target.error);
    });
  }

  /**
   * Retorna a contagem de itens sincronizados e pendentes
   * @returns {Promise<{total: number, pendentes: number, sincronizados: number}>}
   */
  async function obterEstatisticas() {
    const todos = await listarTodos();
    const pendentes = todos.filter(c => !c.sincronizado).length;
    return {
      total: todos.length,
      pendentes: pendentes,
      sincronizados: todos.length - pendentes
    };
  }

  return {
    init,
    salvar,
    listarTodos,
    obterPorId,
    excluir,
    marcarComoSincronizados,
    obterEstatisticas
  };
})();

// Exporta para escopo global/módulos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = RuralStorage;
} else {
  window.RuralStorage = RuralStorage;
}
