/**
 * Las pruebas de VS Code (src/vs/workbench/contrib/scm/test/browser/scmHistory.test.ts, MIT), copiadas una por una:
 * mismas historias de ejemplo y mismos carriles/colores esperados. Al final, historias propias (octopus, varias páginas)
 * y el dibujo de cada fila comparado con lo que dibuja renderSCMHistoryItemGraph.
 */
import assert from 'node:assert'
import { describe, test } from 'vitest'
import { COLORES, COLOR_REF, COLOR_REF_BASE, COLOR_REF_REMOTA, ID_ENTRANTES, ID_SALIENTES, carriles, columnaDe, cssColor, dibujarFila, dibujarRelleno, insignias, mapaDeColores, type ColorId, type ItemHistoria, type RefHistoria } from './grafico-carriles'
import vscode from './grafico-vscode.json'

function item(id: string, padres: string[], refs?: RefHistoria[]): ItemHistoria {
  return { id, padres, asunto: '', mensaje: '', refs }
}

describe('carriles (carriles de VS Code)', () => {

	
	test('empty graph', () => {
		const viewModels = carriles([]);

		assert.strictEqual(viewModels.length, 0);
	});


	/**
	 *	* a
	 */

	test('single commit', () => {
		const models = [
			item('a', []),
		];

		const viewModels = carriles(models);

		assert.strictEqual(viewModels.length, 1);

		assert.strictEqual(viewModels[0]!.entrada.length, 0);
		assert.strictEqual(viewModels[0]!.salida.length, 0);
	});

	/**
	 *	* a(b)
	 *	* b(c)
	 *	* c(d)
	 *	* d(e)
	 *	* e
	 */
	test('linear graph', () => {
		const models = [
			item('a', ['b']),
			item('b', ['c']),
			item('c', ['d']),
			item('d', ['e']),
			item('e', []),
		];

		const viewModels = carriles(models);

		assert.strictEqual(viewModels.length, 5);

		// node a
		assert.strictEqual(viewModels[0]!.entrada.length, 0);

		assert.strictEqual(viewModels[0]!.salida.length, 1);
		assert.strictEqual(viewModels[0]!.salida[0]!.id, 'b');
		assert.strictEqual(viewModels[0]!.salida[0]!.color, COLORES[0]);

		// node b
		assert.strictEqual(viewModels[1]!.entrada.length, 1);
		assert.strictEqual(viewModels[1]!.entrada[0]!.id, 'b');
		assert.strictEqual(viewModels[1]!.entrada[0]!.color, COLORES[0]);

		assert.strictEqual(viewModels[1]!.salida.length, 1);
		assert.strictEqual(viewModels[1]!.salida[0]!.id, 'c');
		assert.strictEqual(viewModels[1]!.salida[0]!.color, COLORES[0]);

		// node c
		assert.strictEqual(viewModels[2]!.entrada.length, 1);
		assert.strictEqual(viewModels[2]!.entrada[0]!.id, 'c');
		assert.strictEqual(viewModels[2]!.entrada[0]!.color, COLORES[0]);

		assert.strictEqual(viewModels[2]!.salida.length, 1);
		assert.strictEqual(viewModels[2]!.salida[0]!.id, 'd');
		assert.strictEqual(viewModels[2]!.salida[0]!.color, COLORES[0]);

		// node d
		assert.strictEqual(viewModels[3]!.entrada.length, 1);
		assert.strictEqual(viewModels[3]!.entrada[0]!.id, 'd');
		assert.strictEqual(viewModels[3]!.entrada[0]!.color, COLORES[0]);

		assert.strictEqual(viewModels[3]!.salida.length, 1);
		assert.strictEqual(viewModels[3]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[3]!.salida[0]!.color, COLORES[0]);

		// node e
		assert.strictEqual(viewModels[4]!.entrada.length, 1);
		assert.strictEqual(viewModels[4]!.entrada[0]!.id, 'e');
		assert.strictEqual(viewModels[4]!.entrada[0]!.color, COLORES[0]);

		assert.strictEqual(viewModels[4]!.salida.length, 0);
	});

	/**
	 *	* a(b)
	 *	*   b(c,d)
	 *	|\
	 *	| * d(c)
	 *	|/
	 *	* c(e)
	 *	* e(f)
	 */
	test('merge commit (single commit in topic branch)', () => {
		const models = [
			item('a', ['b']),
			item('b', ['c', 'd']),
			item('d', ['c']),
			item('c', ['e']),
			item('e', ['f']),
		];

		const viewModels = carriles(models);

		assert.strictEqual(viewModels.length, 5);

		// node a
		assert.strictEqual(viewModels[0]!.entrada.length, 0);

		assert.strictEqual(viewModels[0]!.salida.length, 1);
		assert.strictEqual(viewModels[0]!.salida[0]!.id, 'b');
		assert.strictEqual(viewModels[0]!.salida[0]!.color, COLORES[0]);

		// node b
		assert.strictEqual(viewModels[1]!.entrada.length, 1);
		assert.strictEqual(viewModels[1]!.entrada[0]!.id, 'b');
		assert.strictEqual(viewModels[1]!.entrada[0]!.color, COLORES[0]);

		assert.strictEqual(viewModels[1]!.salida.length, 2);
		assert.strictEqual(viewModels[1]!.salida[0]!.id, 'c');
		assert.strictEqual(viewModels[1]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[1]!.salida[1]!.id, 'd');
		assert.strictEqual(viewModels[1]!.salida[1]!.color, COLORES[1]);

		// node d
		assert.strictEqual(viewModels[2]!.entrada.length, 2);
		assert.strictEqual(viewModels[2]!.entrada[0]!.id, 'c');
		assert.strictEqual(viewModels[2]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[2]!.entrada[1]!.id, 'd');
		assert.strictEqual(viewModels[2]!.entrada[1]!.color, COLORES[1]);

		assert.strictEqual(viewModels[2]!.salida.length, 2);
		assert.strictEqual(viewModels[2]!.salida[0]!.id, 'c');
		assert.strictEqual(viewModels[2]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[2]!.salida[1]!.id, 'c');
		assert.strictEqual(viewModels[2]!.salida[1]!.color, COLORES[1]);

		// node c
		assert.strictEqual(viewModels[3]!.entrada.length, 2);
		assert.strictEqual(viewModels[3]!.entrada[0]!.id, 'c');
		assert.strictEqual(viewModels[3]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[3]!.entrada[1]!.id, 'c');
		assert.strictEqual(viewModels[3]!.entrada[1]!.color, COLORES[1]);

		assert.strictEqual(viewModels[3]!.salida.length, 1);
		assert.strictEqual(viewModels[3]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[3]!.salida[0]!.color, COLORES[0]);

		// node e
		assert.strictEqual(viewModels[4]!.entrada.length, 1);
		assert.strictEqual(viewModels[4]!.entrada[0]!.id, 'e');
		assert.strictEqual(viewModels[4]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[4]!.salida.length, 1);
		assert.strictEqual(viewModels[4]!.salida[0]!.id, 'f');
		assert.strictEqual(viewModels[4]!.salida[0]!.color, COLORES[0]);
	});

	/**
	 *	* a(b,c)
	 *	|\
	 *	| * c(d)
	 *	* | b(e)
	 *	* | e(f)
	 *	* | f(d)
	 *	|/
	 *	* d(g)
	 */
	test('merge commit (multiple commits in topic branch)', () => {
		const models = [
			item('a', ['b', 'c']),
			item('c', ['d']),
			item('b', ['e']),
			item('e', ['f']),
			item('f', ['d']),
			item('d', ['g']),
		];

		const viewModels = carriles(models);

		assert.strictEqual(viewModels.length, 6);

		// node a
		assert.strictEqual(viewModels[0]!.entrada.length, 0);

		assert.strictEqual(viewModels[0]!.salida.length, 2);
		assert.strictEqual(viewModels[0]!.salida[0]!.id, 'b');
		assert.strictEqual(viewModels[0]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[0]!.salida[1]!.id, 'c');
		assert.strictEqual(viewModels[0]!.salida[1]!.color, COLORES[1]);

		// node c
		assert.strictEqual(viewModels[1]!.entrada.length, 2);
		assert.strictEqual(viewModels[1]!.entrada[0]!.id, 'b');
		assert.strictEqual(viewModels[1]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[1]!.entrada[1]!.id, 'c');
		assert.strictEqual(viewModels[1]!.entrada[1]!.color, COLORES[1]);

		assert.strictEqual(viewModels[1]!.salida.length, 2);
		assert.strictEqual(viewModels[1]!.salida[0]!.id, 'b');
		assert.strictEqual(viewModels[1]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[1]!.salida[1]!.id, 'd');
		assert.strictEqual(viewModels[1]!.salida[1]!.color, COLORES[1]);

		// node b
		assert.strictEqual(viewModels[2]!.entrada.length, 2);
		assert.strictEqual(viewModels[2]!.entrada[0]!.id, 'b');
		assert.strictEqual(viewModels[2]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[2]!.entrada[1]!.id, 'd');
		assert.strictEqual(viewModels[2]!.entrada[1]!.color, COLORES[1]);

		assert.strictEqual(viewModels[2]!.salida.length, 2);
		assert.strictEqual(viewModels[2]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[2]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[2]!.salida[1]!.id, 'd');
		assert.strictEqual(viewModels[2]!.salida[1]!.color, COLORES[1]);

		// node e
		assert.strictEqual(viewModels[3]!.entrada.length, 2);
		assert.strictEqual(viewModels[3]!.entrada[0]!.id, 'e');
		assert.strictEqual(viewModels[3]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[3]!.entrada[1]!.id, 'd');
		assert.strictEqual(viewModels[3]!.entrada[1]!.color, COLORES[1]);

		assert.strictEqual(viewModels[3]!.salida.length, 2);
		assert.strictEqual(viewModels[3]!.salida[0]!.id, 'f');
		assert.strictEqual(viewModels[3]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[3]!.salida[1]!.id, 'd');
		assert.strictEqual(viewModels[3]!.salida[1]!.color, COLORES[1]);

		// node f
		assert.strictEqual(viewModels[4]!.entrada.length, 2);
		assert.strictEqual(viewModels[4]!.entrada[0]!.id, 'f');
		assert.strictEqual(viewModels[4]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[4]!.entrada[1]!.id, 'd');
		assert.strictEqual(viewModels[4]!.entrada[1]!.color, COLORES[1]);

		assert.strictEqual(viewModels[4]!.salida.length, 2);
		assert.strictEqual(viewModels[4]!.salida[0]!.id, 'd');
		assert.strictEqual(viewModels[4]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[4]!.salida[1]!.id, 'd');
		assert.strictEqual(viewModels[4]!.salida[1]!.color, COLORES[1]);

		// node d
		assert.strictEqual(viewModels[5]!.entrada.length, 2);
		assert.strictEqual(viewModels[5]!.entrada[0]!.id, 'd');
		assert.strictEqual(viewModels[5]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[5]!.entrada[1]!.id, 'd');
		assert.strictEqual(viewModels[5]!.entrada[1]!.color, COLORES[1]);

		assert.strictEqual(viewModels[5]!.salida.length, 1);
		assert.strictEqual(viewModels[5]!.salida[0]!.id, 'g');
		assert.strictEqual(viewModels[5]!.salida[0]!.color, COLORES[0]);
	});

	/**
	 * 	* a(b,c)
	 * 	|\
	 * 	| * c(b)
	 * 	|/
	 * 	* b(d,e)
	 * 	|\
	 * 	| * e(f)
	 * 	| * f(g)
	 * 	* | d(h)
	 */
	test('create brach from merge commit', () => {
		const models = [
			item('a', ['b', 'c']),
			item('c', ['b']),
			item('b', ['d', 'e']),
			item('e', ['f']),
			item('f', ['g']),
			item('d', ['h']),
		];

		const viewModels = carriles(models);

		assert.strictEqual(viewModels.length, 6);

		// node a
		assert.strictEqual(viewModels[0]!.entrada.length, 0);

		assert.strictEqual(viewModels[0]!.salida.length, 2);
		assert.strictEqual(viewModels[0]!.salida[0]!.id, 'b');
		assert.strictEqual(viewModels[0]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[0]!.salida[1]!.id, 'c');
		assert.strictEqual(viewModels[0]!.salida[1]!.color, COLORES[1]);

		// node c
		assert.strictEqual(viewModels[1]!.entrada.length, 2);
		assert.strictEqual(viewModels[1]!.entrada[0]!.id, 'b');
		assert.strictEqual(viewModels[1]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[1]!.entrada[1]!.id, 'c');
		assert.strictEqual(viewModels[1]!.entrada[1]!.color, COLORES[1]);

		assert.strictEqual(viewModels[1]!.salida.length, 2);
		assert.strictEqual(viewModels[1]!.salida[0]!.id, 'b');
		assert.strictEqual(viewModels[1]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[1]!.salida[1]!.id, 'b');
		assert.strictEqual(viewModels[1]!.salida[1]!.color, COLORES[1]);

		// node b
		assert.strictEqual(viewModels[2]!.entrada.length, 2);
		assert.strictEqual(viewModels[2]!.entrada[0]!.id, 'b');
		assert.strictEqual(viewModels[2]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[2]!.entrada[1]!.id, 'b');
		assert.strictEqual(viewModels[2]!.entrada[1]!.color, COLORES[1]);

		assert.strictEqual(viewModels[2]!.salida.length, 2);
		assert.strictEqual(viewModels[2]!.salida[0]!.id, 'd');
		assert.strictEqual(viewModels[2]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[2]!.salida[1]!.id, 'e');
		assert.strictEqual(viewModels[2]!.salida[1]!.color, COLORES[2]);

		// node e
		assert.strictEqual(viewModels[3]!.entrada.length, 2);
		assert.strictEqual(viewModels[3]!.entrada[0]!.id, 'd');
		assert.strictEqual(viewModels[3]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[3]!.entrada[1]!.id, 'e');
		assert.strictEqual(viewModels[3]!.entrada[1]!.color, COLORES[2]);

		assert.strictEqual(viewModels[3]!.salida.length, 2);
		assert.strictEqual(viewModels[3]!.salida[0]!.id, 'd');
		assert.strictEqual(viewModels[3]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[3]!.salida[1]!.id, 'f');
		assert.strictEqual(viewModels[3]!.salida[1]!.color, COLORES[2]);

		// node f
		assert.strictEqual(viewModels[4]!.entrada.length, 2);
		assert.strictEqual(viewModels[4]!.entrada[0]!.id, 'd');
		assert.strictEqual(viewModels[4]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[4]!.entrada[1]!.id, 'f');
		assert.strictEqual(viewModels[4]!.entrada[1]!.color, COLORES[2]);

		assert.strictEqual(viewModels[4]!.salida.length, 2);
		assert.strictEqual(viewModels[4]!.salida[0]!.id, 'd');
		assert.strictEqual(viewModels[4]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[4]!.salida[1]!.id, 'g');
		assert.strictEqual(viewModels[4]!.salida[1]!.color, COLORES[2]);

		// node d
		assert.strictEqual(viewModels[5]!.entrada.length, 2);
		assert.strictEqual(viewModels[5]!.entrada[0]!.id, 'd');
		assert.strictEqual(viewModels[5]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[5]!.entrada[1]!.id, 'g');
		assert.strictEqual(viewModels[5]!.entrada[1]!.color, COLORES[2]);

		assert.strictEqual(viewModels[5]!.salida.length, 2);
		assert.strictEqual(viewModels[5]!.salida[0]!.id, 'h');
		assert.strictEqual(viewModels[5]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[5]!.salida[1]!.id, 'g');
		assert.strictEqual(viewModels[5]!.salida[1]!.color, COLORES[2]);
	});


	/**
	 * 	* a(b,c)
	 * 	|\
	 * 	| * c(d)
	 * 	* | b(e,f)
	 * 	|\|
	 * 	| |\
	 * 	| | * f(g)
	 * 	* | | e(g)
	 * 	| * | d(g)
	 * 	|/ /
	 * 	| /
	 * 	|/
	 * 	* g(h)
	 */
	test('create multiple branches from a commit', () => {
		const models = [
			item('a', ['b', 'c']),
			item('c', ['d']),
			item('b', ['e', 'f']),
			item('f', ['g']),
			item('e', ['g']),
			item('d', ['g']),
			item('g', ['h']),
		] ;

		const viewModels = carriles(models);

		assert.strictEqual(viewModels.length, 7);

		// node a
		assert.strictEqual(viewModels[0]!.entrada.length, 0);

		assert.strictEqual(viewModels[0]!.salida.length, 2);
		assert.strictEqual(viewModels[0]!.salida[0]!.id, 'b');
		assert.strictEqual(viewModels[0]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[0]!.salida[1]!.id, 'c');
		assert.strictEqual(viewModels[0]!.salida[1]!.color, COLORES[1]);

		// node c
		assert.strictEqual(viewModels[1]!.entrada.length, 2);
		assert.strictEqual(viewModels[1]!.entrada[0]!.id, 'b');
		assert.strictEqual(viewModels[1]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[1]!.entrada[1]!.id, 'c');
		assert.strictEqual(viewModels[1]!.entrada[1]!.color, COLORES[1]);

		assert.strictEqual(viewModels[1]!.salida.length, 2);
		assert.strictEqual(viewModels[1]!.salida[0]!.id, 'b');
		assert.strictEqual(viewModels[1]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[1]!.salida[1]!.id, 'd');
		assert.strictEqual(viewModels[1]!.salida[1]!.color, COLORES[1]);

		// node b
		assert.strictEqual(viewModels[2]!.entrada.length, 2);
		assert.strictEqual(viewModels[2]!.entrada[0]!.id, 'b');
		assert.strictEqual(viewModels[2]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[2]!.entrada[1]!.id, 'd');
		assert.strictEqual(viewModels[2]!.entrada[1]!.color, COLORES[1]);

		assert.strictEqual(viewModels[2]!.salida.length, 3);
		assert.strictEqual(viewModels[2]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[2]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[2]!.salida[1]!.id, 'd');
		assert.strictEqual(viewModels[2]!.salida[1]!.color, COLORES[1]);
		assert.strictEqual(viewModels[2]!.salida[2]!.id, 'f');
		assert.strictEqual(viewModels[2]!.salida[2]!.color, COLORES[2]);

		// node f
		assert.strictEqual(viewModels[3]!.entrada.length, 3);
		assert.strictEqual(viewModels[3]!.entrada[0]!.id, 'e');
		assert.strictEqual(viewModels[3]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[3]!.entrada[1]!.id, 'd');
		assert.strictEqual(viewModels[3]!.entrada[1]!.color, COLORES[1]);
		assert.strictEqual(viewModels[3]!.entrada[2]!.id, 'f');
		assert.strictEqual(viewModels[3]!.entrada[2]!.color, COLORES[2]);

		assert.strictEqual(viewModels[3]!.salida.length, 3);
		assert.strictEqual(viewModels[3]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[3]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[3]!.salida[1]!.id, 'd');
		assert.strictEqual(viewModels[3]!.salida[1]!.color, COLORES[1]);
		assert.strictEqual(viewModels[3]!.salida[2]!.id, 'g');
		assert.strictEqual(viewModels[3]!.salida[2]!.color, COLORES[2]);

		// node e
		assert.strictEqual(viewModels[4]!.entrada.length, 3);
		assert.strictEqual(viewModels[4]!.entrada[0]!.id, 'e');
		assert.strictEqual(viewModels[4]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[4]!.entrada[1]!.id, 'd');
		assert.strictEqual(viewModels[4]!.entrada[1]!.color, COLORES[1]);
		assert.strictEqual(viewModels[4]!.entrada[2]!.id, 'g');
		assert.strictEqual(viewModels[4]!.entrada[2]!.color, COLORES[2]);

		assert.strictEqual(viewModels[4]!.salida.length, 3);
		assert.strictEqual(viewModels[4]!.salida[0]!.id, 'g');
		assert.strictEqual(viewModels[4]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[4]!.salida[1]!.id, 'd');
		assert.strictEqual(viewModels[4]!.salida[1]!.color, COLORES[1]);
		assert.strictEqual(viewModels[4]!.salida[2]!.id, 'g');
		assert.strictEqual(viewModels[4]!.salida[2]!.color, COLORES[2]);

		// node d
		assert.strictEqual(viewModels[5]!.entrada.length, 3);
		assert.strictEqual(viewModels[5]!.entrada[0]!.id, 'g');
		assert.strictEqual(viewModels[5]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[5]!.entrada[1]!.id, 'd');
		assert.strictEqual(viewModels[5]!.entrada[1]!.color, COLORES[1]);
		assert.strictEqual(viewModels[5]!.entrada[2]!.id, 'g');
		assert.strictEqual(viewModels[5]!.entrada[2]!.color, COLORES[2]);

		assert.strictEqual(viewModels[5]!.salida.length, 3);
		assert.strictEqual(viewModels[5]!.salida[0]!.id, 'g');
		assert.strictEqual(viewModels[5]!.salida[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[5]!.salida[1]!.id, 'g');
		assert.strictEqual(viewModels[5]!.salida[1]!.color, COLORES[1]);
		assert.strictEqual(viewModels[5]!.salida[2]!.id, 'g');
		assert.strictEqual(viewModels[5]!.salida[2]!.color, COLORES[2]);

		// node g
		assert.strictEqual(viewModels[6]!.entrada.length, 3);
		assert.strictEqual(viewModels[6]!.entrada[0]!.id, 'g');
		assert.strictEqual(viewModels[6]!.entrada[0]!.color, COLORES[0]);
		assert.strictEqual(viewModels[6]!.entrada[1]!.id, 'g');
		assert.strictEqual(viewModels[6]!.entrada[1]!.color, COLORES[1]);
		assert.strictEqual(viewModels[6]!.entrada[2]!.id, 'g');
		assert.strictEqual(viewModels[6]!.entrada[2]!.color, COLORES[2]);

		assert.strictEqual(viewModels[6]!.salida.length, 1);
		assert.strictEqual(viewModels[6]!.salida[0]!.id, 'h');
		assert.strictEqual(viewModels[6]!.salida[0]!.color, COLORES[0]);
	});

	/**
	 *	* a(b,c)
	 *	* d(e,c)
	 *	* c(b)
	 *	* b(f)
	 *	* e(f)
	 */
	test('merge commit with a parent that is already in a swimlane', () => {
		const models = [
			item('a', ['b', 'c']),
			item('d', ['e', 'c']),
			item('c', ['b']),
			item('b', ['f']),
			item('e', ['f']),
		];

		const viewModels = carriles(models);

		assert.deepStrictEqual(viewModels.map(viewModel => ({
			id: viewModel.item.id,
			entrada: viewModel.entrada,
			salida: viewModel.salida
		})), [
			{
				id: 'a',
				entrada: [],
				salida: [
					{ id: 'b', color: COLORES[0] },
					{ id: 'c', color: COLORES[1] }
				]
			},
			{
				// The swimlane to parent c uses the color of the existing swimlane of c
				id: 'd',
				entrada: [
					{ id: 'b', color: COLORES[0] },
					{ id: 'c', color: COLORES[1] }
				],
				salida: [
					{ id: 'b', color: COLORES[0] },
					{ id: 'c', color: COLORES[1] },
					{ id: 'e', color: COLORES[2] },
					{ id: 'c', color: COLORES[1] }
				]
			},
			{
				id: 'c',
				entrada: [
					{ id: 'b', color: COLORES[0] },
					{ id: 'c', color: COLORES[1] },
					{ id: 'e', color: COLORES[2] },
					{ id: 'c', color: COLORES[1] }
				],
				salida: [
					{ id: 'b', color: COLORES[0] },
					{ id: 'b', color: COLORES[1] },
					{ id: 'e', color: COLORES[2] }
				]
			},
			{
				id: 'b',
				entrada: [
					{ id: 'b', color: COLORES[0] },
					{ id: 'b', color: COLORES[1] },
					{ id: 'e', color: COLORES[2] }
				],
				salida: [
					{ id: 'f', color: COLORES[0] },
					{ id: 'e', color: COLORES[2] }
				]
			},
			{
				id: 'e',
				entrada: [
					{ id: 'f', color: COLORES[0] },
					{ id: 'e', color: COLORES[2] }
				],
				salida: [
					{ id: 'f', color: COLORES[0] },
					{ id: 'f', color: COLORES[2] }
				]
			}
		]);
	});

	/**
	 * 	* a(b) [topic]
	 * 	* b(c)
	 * 	* c(d) [origin/topic]
	 * 	* d(e)
	 * 	* e(f,g)
	 * 	|\
	 * 	| * g(h) [origin/main]
	 */
	test('graph with color map', () => {
		const models = [
			item('a', ['b'], [{ id: 'topic', nombre: 'topic' }]),
			item('b', ['c']),
			item('c', ['d'], [{ id: 'origin/topic', nombre: 'origin/topic' }]),
			item('d', ['e']),
			item('e', ['f', 'g']),
			item('g', ['h'], [{ id: 'origin/main', nombre: 'origin/main' }])
		];

		const colorMap = new Map<string, ColorId>([
			['topic', COLOR_REF],
			['origin/topic', COLOR_REF_REMOTA],
			['origin/main', COLOR_REF_BASE],
		]);

		const viewModels = carriles(models, colorMap);

		assert.strictEqual(viewModels.length, 6);

		// node a
		assert.strictEqual(viewModels[0]!.entrada.length, 0);

		assert.strictEqual(viewModels[0]!.salida.length, 1);
		assert.strictEqual(viewModels[0]!.salida[0]!.id, 'b');
		assert.strictEqual(viewModels[0]!.salida[0]!.color, COLOR_REF);

		// node b
		assert.strictEqual(viewModels[1]!.entrada.length, 1);
		assert.strictEqual(viewModels[1]!.entrada[0]!.id, 'b');
		assert.strictEqual(viewModels[1]!.entrada[0]!.color, COLOR_REF);

		assert.strictEqual(viewModels[1]!.salida.length, 1);
		assert.strictEqual(viewModels[1]!.salida[0]!.id, 'c');
		assert.strictEqual(viewModels[1]!.salida[0]!.color, COLOR_REF);

		// node c
		assert.strictEqual(viewModels[2]!.entrada.length, 1);
		assert.strictEqual(viewModels[2]!.entrada[0]!.id, 'c');
		assert.strictEqual(viewModels[2]!.entrada[0]!.color, COLOR_REF);

		assert.strictEqual(viewModels[2]!.salida.length, 1);
		assert.strictEqual(viewModels[2]!.salida[0]!.id, 'd');
		assert.strictEqual(viewModels[2]!.salida[0]!.color, COLOR_REF_REMOTA);

		// node d
		assert.strictEqual(viewModels[3]!.entrada.length, 1);
		assert.strictEqual(viewModels[3]!.entrada[0]!.id, 'd');
		assert.strictEqual(viewModels[3]!.entrada[0]!.color, COLOR_REF_REMOTA);

		assert.strictEqual(viewModels[3]!.salida.length, 1);
		assert.strictEqual(viewModels[3]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[3]!.salida[0]!.color, COLOR_REF_REMOTA);

		// node e
		assert.strictEqual(viewModels[4]!.entrada.length, 1);
		assert.strictEqual(viewModels[4]!.entrada[0]!.id, 'e');
		assert.strictEqual(viewModels[4]!.entrada[0]!.color, COLOR_REF_REMOTA);

		assert.strictEqual(viewModels[4]!.salida.length, 2);
		assert.strictEqual(viewModels[4]!.salida[0]!.id, 'f');
		assert.strictEqual(viewModels[4]!.salida[0]!.color, COLOR_REF_REMOTA);
		assert.strictEqual(viewModels[4]!.salida[1]!.id, 'g');
		assert.strictEqual(viewModels[4]!.salida[1]!.color, COLOR_REF_BASE);

		// node g
		assert.strictEqual(viewModels[5]!.entrada.length, 2);
		assert.strictEqual(viewModels[5]!.entrada[0]!.id, 'f');
		assert.strictEqual(viewModels[5]!.entrada[0]!.color, COLOR_REF_REMOTA);
		assert.strictEqual(viewModels[5]!.entrada[1]!.id, 'g');
		assert.strictEqual(viewModels[5]!.entrada[1]!.color, COLOR_REF_BASE);

		assert.strictEqual(viewModels[5]!.salida.length, 2);
		assert.strictEqual(viewModels[5]!.salida[0]!.id, 'f');
		assert.strictEqual(viewModels[5]!.salida[0]!.color, COLOR_REF_REMOTA);
		assert.strictEqual(viewModels[5]!.salida[1]!.id, 'h');
		assert.strictEqual(viewModels[5]!.salida[1]!.color, COLOR_REF_BASE);
	});

	/**
	 * 	* a(b) [origin/main]
	 * 	* b(e)
	 * 	| * c(d) [main]
	 * 	| * d(e)
	 * 	|/
	 * 	* e(f)
	 * 	* f(g)
	*/
	test('graph with incoming/outgoing changes (remote ref first)', () => {
		const models = [
			item('a', ['b'], [{ id: 'origin/main', nombre: 'origin/main' }]),
			item('b', ['e']),
			item('c', ['d'], [{ id: 'main', nombre: 'main' }]),
			item('d', ['e']),
			item('e', ['f']),
			item('f', ['g']),
		] ;

		const colorMap = new Map<string, ColorId>([
			['origin/main', COLOR_REF_REMOTA],
			['main', COLOR_REF]
		]);

		const viewModels = carriles(
			models,
			colorMap,
			{ id: 'main', nombre: 'main', revision: 'c' },
			{ id: 'origin/main', nombre: 'origin/main', revision: 'a' },
			undefined,
			true,
			true,
			'e'
		);

		assert.strictEqual(viewModels.length, 8);

		// node a
		assert.strictEqual(viewModels[0]!.tipo, 'node');
		assert.strictEqual(viewModels[0]!.entrada.length, 0);

		assert.strictEqual(viewModels[0]!.salida.length, 1);
		assert.strictEqual(viewModels[0]!.salida[0]!.id, 'b');
		assert.strictEqual(viewModels[0]!.salida[0]!.color, COLOR_REF_REMOTA);

		// node b
		assert.strictEqual(viewModels[1]!.tipo, 'node');
		assert.strictEqual(viewModels[1]!.entrada.length, 1);
		assert.strictEqual(viewModels[1]!.entrada[0]!.color, COLOR_REF_REMOTA);

		assert.strictEqual(viewModels[1]!.salida.length, 1);
		assert.strictEqual(viewModels[1]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[1]!.salida[0]!.color, COLOR_REF_REMOTA);

		// outgoing changes node
		assert.strictEqual(viewModels[2]!.tipo, 'outgoing-changes');
		assert.strictEqual(viewModels[2]!.entrada.length, 1);
		assert.strictEqual(viewModels[2]!.entrada[0]!.id, 'e');
		assert.strictEqual(viewModels[2]!.entrada[0]!.color, COLOR_REF_REMOTA);

		assert.strictEqual(viewModels[2]!.salida.length, 2);
		assert.strictEqual(viewModels[2]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[2]!.salida[0]!.color, COLOR_REF_REMOTA);
		assert.strictEqual(viewModels[2]!.salida[1]!.id, 'c');
		assert.strictEqual(viewModels[2]!.salida[1]!.color, COLOR_REF);

		// node c
		assert.strictEqual(viewModels[3]!.tipo, 'HEAD');
		assert.strictEqual(viewModels[3]!.entrada.length, 2);
		assert.strictEqual(viewModels[3]!.entrada[0]!.id, 'e');
		assert.strictEqual(viewModels[3]!.entrada[0]!.color, COLOR_REF_REMOTA);
		assert.strictEqual(viewModels[3]!.entrada[1]!.id, 'c');
		assert.strictEqual(viewModels[3]!.entrada[1]!.color, COLOR_REF);

		assert.strictEqual(viewModels[3]!.salida.length, 2);
		assert.strictEqual(viewModels[3]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[3]!.salida[0]!.color, COLOR_REF_REMOTA);
		assert.strictEqual(viewModels[3]!.salida[1]!.id, 'd');
		assert.strictEqual(viewModels[3]!.salida[1]!.color, COLOR_REF);

		// node d
		assert.strictEqual(viewModels[4]!.tipo, 'node');
		assert.strictEqual(viewModels[4]!.entrada.length, 2);
		assert.strictEqual(viewModels[4]!.entrada[0]!.id, ID_ENTRANTES);
		assert.strictEqual(viewModels[4]!.entrada[0]!.color, COLOR_REF_REMOTA);
		assert.strictEqual(viewModels[4]!.entrada[1]!.id, 'd');
		assert.strictEqual(viewModels[4]!.entrada[1]!.color, COLOR_REF);

		assert.strictEqual(viewModels[4]!.salida.length, 2);
		assert.strictEqual(viewModels[4]!.salida[0]!.id, ID_ENTRANTES);
		assert.strictEqual(viewModels[4]!.salida[0]!.color, COLOR_REF_REMOTA);
		assert.strictEqual(viewModels[4]!.salida[1]!.id, 'e');
		assert.strictEqual(viewModels[4]!.salida[1]!.color, COLOR_REF);

		// incoming changes node
		assert.strictEqual(viewModels[5]!.tipo, 'incoming-changes');
		assert.strictEqual(viewModels[5]!.entrada.length, 2);
		assert.strictEqual(viewModels[5]!.entrada[0]!.id, ID_ENTRANTES);
		assert.strictEqual(viewModels[5]!.entrada[0]!.color, COLOR_REF_REMOTA);
		assert.strictEqual(viewModels[5]!.entrada[1]!.id, 'e');
		assert.strictEqual(viewModels[5]!.entrada[1]!.color, COLOR_REF);

		assert.strictEqual(viewModels[5]!.salida.length, 2);
		assert.strictEqual(viewModels[5]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[5]!.salida[0]!.color, COLOR_REF_REMOTA);
		assert.strictEqual(viewModels[5]!.salida[1]!.id, 'e');
		assert.strictEqual(viewModels[5]!.salida[1]!.color, COLOR_REF);

		// node e
		assert.strictEqual(viewModels[6]!.tipo, 'node');
		assert.strictEqual(viewModels[6]!.entrada.length, 2);
		assert.strictEqual(viewModels[6]!.entrada[0]!.id, 'e');
		assert.strictEqual(viewModels[6]!.entrada[0]!.color, COLOR_REF_REMOTA);
		assert.strictEqual(viewModels[6]!.entrada[1]!.id, 'e');
		assert.strictEqual(viewModels[6]!.entrada[1]!.color, COLOR_REF);

		assert.strictEqual(viewModels[6]!.salida.length, 1);
		assert.strictEqual(viewModels[6]!.salida[0]!.id, 'f');
		assert.strictEqual(viewModels[6]!.salida[0]!.color, COLOR_REF_REMOTA);

		// node f
		assert.strictEqual(viewModels[7]!.tipo, 'node');
		assert.strictEqual(viewModels[7]!.entrada.length, 1);
		assert.strictEqual(viewModels[7]!.entrada[0]!.id, 'f');
		assert.strictEqual(viewModels[7]!.entrada[0]!.color, COLOR_REF_REMOTA);

		assert.strictEqual(viewModels[7]!.salida.length, 1);
		assert.strictEqual(viewModels[7]!.salida[0]!.id, 'g');
		assert.strictEqual(viewModels[7]!.salida[0]!.color, COLOR_REF_REMOTA);
	});

	/**
	 * 	* a(b) [main]
	 * 	* b(e)
	 * 	| * c(d) [origin/main]
	 * 	| * d(e)
	 * 	|/
	 * 	* e(f)
	 * 	* f(g)
	*/
	test('graph with incoming/outgoing changes (local ref first)', () => {
		const models = [
			item('a', ['b'], [{ id: 'main', nombre: 'main' }]),
			item('b', ['e']),
			item('c', ['d'], [{ id: 'origin/main', nombre: 'origin/main' }]),
			item('d', ['e']),
			item('e', ['f']),
			item('f', ['g']),
		] ;

		const colorMap = new Map<string, ColorId>([
			['origin/main', COLOR_REF_REMOTA],
			['main', COLOR_REF]
		]);

		const viewModels = carriles(
			models,
			colorMap,
			{ id: 'main', nombre: 'main', revision: 'a' },
			{ id: 'origin/main', nombre: 'origin/main', revision: 'c' },
			undefined,
			true,
			true,
			'e'
		);

		assert.strictEqual(viewModels.length, 8);

		// outgoing changes node
		assert.strictEqual(viewModels[0]!.tipo, 'outgoing-changes');
		assert.strictEqual(viewModels[0]!.entrada.length, 0);

		assert.strictEqual(viewModels[0]!.salida.length, 1);
		assert.strictEqual(viewModels[0]!.salida[0]!.id, 'a');
		assert.strictEqual(viewModels[0]!.salida[0]!.color, COLOR_REF);

		// node a
		assert.strictEqual(viewModels[1]!.tipo, 'HEAD');
		assert.strictEqual(viewModels[1]!.entrada.length, 1);
		assert.strictEqual(viewModels[1]!.entrada[0]!.id, 'a');
		assert.strictEqual(viewModels[1]!.entrada[0]!.color, COLOR_REF);

		assert.strictEqual(viewModels[1]!.salida.length, 1);
		assert.strictEqual(viewModels[1]!.salida[0]!.id, 'b');
		assert.strictEqual(viewModels[1]!.salida[0]!.color, COLOR_REF);

		// node b
		assert.strictEqual(viewModels[2]!.tipo, 'node');
		assert.strictEqual(viewModels[2]!.entrada.length, 1);
		assert.strictEqual(viewModels[2]!.entrada[0]!.id, 'b');
		assert.strictEqual(viewModels[2]!.entrada[0]!.color, COLOR_REF);

		assert.strictEqual(viewModels[2]!.salida.length, 1);
		assert.strictEqual(viewModels[2]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[2]!.salida[0]!.color, COLOR_REF);

		// node c
		assert.strictEqual(viewModels[3]!.tipo, 'node');
		assert.strictEqual(viewModels[3]!.entrada.length, 1);
		assert.strictEqual(viewModels[3]!.entrada[0]!.id, 'e');
		assert.strictEqual(viewModels[3]!.entrada[0]!.color, COLOR_REF);

		assert.strictEqual(viewModels[3]!.salida.length, 2);
		assert.strictEqual(viewModels[3]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[3]!.salida[0]!.color, COLOR_REF);
		assert.strictEqual(viewModels[3]!.salida[1]!.id, 'd');
		assert.strictEqual(viewModels[3]!.salida[1]!.color, COLOR_REF_REMOTA);

		// node d
		assert.strictEqual(viewModels[4]!.tipo, 'node');
		assert.strictEqual(viewModels[4]!.entrada.length, 2);
		assert.strictEqual(viewModels[4]!.entrada[0]!.id, 'e');
		assert.strictEqual(viewModels[4]!.entrada[0]!.color, COLOR_REF);
		assert.strictEqual(viewModels[4]!.entrada[1]!.id, 'd');
		assert.strictEqual(viewModels[4]!.entrada[1]!.color, COLOR_REF_REMOTA);

		assert.strictEqual(viewModels[4]!.salida.length, 2);
		assert.strictEqual(viewModels[4]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[4]!.salida[0]!.color, COLOR_REF);
		assert.strictEqual(viewModels[4]!.salida[1]!.id, ID_ENTRANTES);
		assert.strictEqual(viewModels[4]!.salida[1]!.color, COLOR_REF_REMOTA);

		// incoming changes node
		assert.strictEqual(viewModels[5]!.tipo, 'incoming-changes');
		assert.strictEqual(viewModels[5]!.entrada.length, 2);
		assert.strictEqual(viewModels[5]!.entrada[0]!.id, 'e');
		assert.strictEqual(viewModels[5]!.entrada[0]!.color, COLOR_REF);
		assert.strictEqual(viewModels[5]!.entrada[1]!.id, ID_ENTRANTES);
		assert.strictEqual(viewModels[5]!.entrada[1]!.color, COLOR_REF_REMOTA);

		assert.strictEqual(viewModels[5]!.salida.length, 2);
		assert.strictEqual(viewModels[5]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[5]!.salida[0]!.color, COLOR_REF);
		assert.strictEqual(viewModels[5]!.salida[1]!.id, 'e');
		assert.strictEqual(viewModels[5]!.salida[1]!.color, COLOR_REF_REMOTA);

		// node e
		assert.strictEqual(viewModels[6]!.tipo, 'node');
		assert.strictEqual(viewModels[6]!.entrada.length, 2);
		assert.strictEqual(viewModels[6]!.entrada[0]!.id, 'e');
		assert.strictEqual(viewModels[6]!.entrada[0]!.color, COLOR_REF);
		assert.strictEqual(viewModels[6]!.entrada[1]!.id, 'e');
		assert.strictEqual(viewModels[6]!.entrada[1]!.color, COLOR_REF_REMOTA);

		assert.strictEqual(viewModels[6]!.salida.length, 1);
		assert.strictEqual(viewModels[6]!.salida[0]!.id, 'f');
		assert.strictEqual(viewModels[6]!.salida[0]!.color, COLOR_REF);

		// node f
		assert.strictEqual(viewModels[7]!.tipo, 'node');
		assert.strictEqual(viewModels[7]!.entrada.length, 1);
		assert.strictEqual(viewModels[7]!.entrada[0]!.id, 'f');
		assert.strictEqual(viewModels[7]!.entrada[0]!.color, COLOR_REF);

		assert.strictEqual(viewModels[7]!.salida.length, 1);
		assert.strictEqual(viewModels[7]!.salida[0]!.id, 'g');
		assert.strictEqual(viewModels[7]!.salida[0]!.color, COLOR_REF);
	});

	/**
	 * 	* a(b) [origin/main]
	 * 	* b(c,d)
	 * 	|\
	 * 	| * c(e) [main]
	 * 	* | d(e)
	 *  |/
	 * 	* e(f)
	 * 	* f(g)
	*/
	test('graph with merged incoming changes', () => {
		const models = [
			item('a', ['b'], [{ id: 'origin/main', nombre: 'origin/main' }]),
			item('b', ['c', 'd']),
			item('c', ['e'], [{ id: 'main', nombre: 'main' }]),
			item('d', ['e']),
			item('e', ['f']),
			item('f', ['g']),
		] ;

		const colorMap = new Map<string, ColorId>([
			['origin/main', COLOR_REF_REMOTA],
			['main', COLOR_REF]
		]);

		const viewModels = carriles(
			models,
			colorMap,
			{ id: 'main', nombre: 'main', revision: 'c' },
			{ id: 'origin/main', nombre: 'origin/main', revision: 'a' },
			undefined,
			true,
			true,
			'c'
		);

		assert.strictEqual(viewModels.length, 6);

		// node a
		assert.strictEqual(viewModels[0]!.tipo, 'node');
		assert.strictEqual(viewModels[0]!.entrada.length, 0);

		assert.strictEqual(viewModels[0]!.salida.length, 1);
		assert.strictEqual(viewModels[0]!.salida[0]!.id, 'b');
		assert.strictEqual(viewModels[0]!.salida[0]!.color, COLOR_REF_REMOTA);

		// node b
		assert.strictEqual(viewModels[1]!.tipo, 'node');
		assert.strictEqual(viewModels[1]!.entrada.length, 1);
		assert.strictEqual(viewModels[1]!.entrada[0]!.color, COLOR_REF_REMOTA);

		assert.strictEqual(viewModels[1]!.salida.length, 2);
		assert.strictEqual(viewModels[1]!.salida[0]!.id, 'c');
		assert.strictEqual(viewModels[1]!.salida[0]!.color, COLOR_REF_REMOTA);
		assert.strictEqual(viewModels[1]!.salida[1]!.id, 'd');
		assert.strictEqual(viewModels[1]!.salida[1]!.color, COLORES[0]);

		// node c
		assert.strictEqual(viewModels[2]!.tipo, 'HEAD');
		assert.strictEqual(viewModels[2]!.entrada.length, 2);
		assert.strictEqual(viewModels[2]!.entrada[0]!.id, 'c');
		assert.strictEqual(viewModels[2]!.entrada[0]!.color, COLOR_REF_REMOTA);
		assert.strictEqual(viewModels[2]!.entrada[1]!.id, 'd');
		assert.strictEqual(viewModels[2]!.entrada[1]!.color, COLORES[0]);

		assert.strictEqual(viewModels[2]!.salida.length, 2);
		assert.strictEqual(viewModels[2]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[2]!.salida[0]!.color, COLOR_REF);
		assert.strictEqual(viewModels[2]!.salida[1]!.id, 'd');
		assert.strictEqual(viewModels[2]!.salida[1]!.color, COLORES[0]);

		// node d
		assert.strictEqual(viewModels[3]!.tipo, 'node');
		assert.strictEqual(viewModels[3]!.entrada.length, 2);
		assert.strictEqual(viewModels[3]!.entrada[0]!.id, 'e');
		assert.strictEqual(viewModels[3]!.entrada[0]!.color, COLOR_REF);
		assert.strictEqual(viewModels[3]!.entrada[1]!.id, 'd');
		assert.strictEqual(viewModels[3]!.entrada[1]!.color, COLORES[0]);

		assert.strictEqual(viewModels[3]!.salida.length, 2);
		assert.strictEqual(viewModels[3]!.salida[0]!.id, 'e');
		assert.strictEqual(viewModels[3]!.salida[0]!.color, COLOR_REF);
		assert.strictEqual(viewModels[3]!.salida[1]!.id, 'e');
		assert.strictEqual(viewModels[3]!.salida[1]!.color, COLORES[0]);

		// node e
		assert.strictEqual(viewModels[4]!.tipo, 'node');
		assert.strictEqual(viewModels[4]!.entrada.length, 2);
		assert.strictEqual(viewModels[4]!.entrada[0]!.id, 'e');
		assert.strictEqual(viewModels[4]!.entrada[0]!.color, COLOR_REF);
		assert.strictEqual(viewModels[4]!.entrada[1]!.id, 'e');
		assert.strictEqual(viewModels[4]!.entrada[1]!.color, COLORES[0]);

		assert.strictEqual(viewModels[4]!.salida.length, 1);
		assert.strictEqual(viewModels[4]!.salida[0]!.id, 'f');
		assert.strictEqual(viewModels[4]!.salida[0]!.color, COLOR_REF);

		// node f
		assert.strictEqual(viewModels[5]!.tipo, 'node');
		assert.strictEqual(viewModels[5]!.entrada.length, 1);
		assert.strictEqual(viewModels[5]!.entrada[0]!.id, 'f');
		assert.strictEqual(viewModels[5]!.entrada[0]!.color, COLOR_REF);

		assert.strictEqual(viewModels[5]!.salida.length, 1);
		assert.strictEqual(viewModels[5]!.salida[0]!.id, 'g');
		assert.strictEqual(viewModels[5]!.salida[0]!.color, COLOR_REF);
	});
});

/** Ids y colores de cada carril, para comparar de una vez. */
const ver = (cs: { id: string; color: string }[]) => cs.map((c) => `${c.id}:${c.color.replace('scmGraph.', '')}`).join(' ')

describe('historias propias', () => {
  /**
   *	*   a(b,c,d)        octopus: tres padres
   *	|\\
   *	| | * d(e)
   *	| * | c(e)
   *	* | | b(e)
   *	|/ /
   *	* e
   */
  test('octopus (fusión de tres ramas)', () => {
    const vms = carriles([item('a', ['b', 'c', 'd']), item('d', ['e']), item('c', ['e']), item('b', ['e']), item('e', [])])
    assert.strictEqual(ver(vms[0]!.salida), 'b:foreground1 c:foreground2 d:foreground3')
    assert.strictEqual(ver(vms[1]!.entrada), 'b:foreground1 c:foreground2 d:foreground3')
    assert.strictEqual(ver(vms[1]!.salida), 'b:foreground1 c:foreground2 e:foreground3')
    assert.strictEqual(ver(vms[2]!.salida), 'b:foreground1 e:foreground2 e:foreground3')
    assert.strictEqual(ver(vms[3]!.salida), 'e:foreground1 e:foreground2 e:foreground3')
    assert.strictEqual(ver(vms[4]!.entrada), 'e:foreground1 e:foreground2 e:foreground3')
    assert.strictEqual(vms[4]!.salida.length, 0)
    assert.deepStrictEqual(vms.map(columnaDe), [0, 2, 1, 0, 0])

    // la fila del octopus: dos curvas -\ (una por cada padre extra), la raya hacia abajo y el círculo doble
    const d = dibujarFila(vms[0]!)
    assert.strictEqual(d.ancho, 44)
    assert.deepStrictEqual(d.trazos, [
      { t: 'path', d: 'M 11 11 A 11 11 0 0 1 22 22 M 11 11 H 11 ', color: COLORES[1], grosor: 1 },
      { t: 'path', d: 'M 22 11 A 11 11 0 0 1 33 22 M 22 11 H 11 ', color: COLORES[2], grosor: 1 },
      { t: 'path', d: 'M 11 11 V 22', color: COLORES[0], grosor: 1 },
      { t: 'circle', cx: 11, cy: 11, r: 6, grosor: 2, color: COLORES[0] },
      { t: 'circle', cx: 11, cy: 11, r: 3, grosor: 2, color: COLORES[0] },
    ])
    // la fila de e: los tres carriles llegan al mismo commit (dos con curva / y -)
    const e = dibujarFila(vms[4]!)
    assert.deepStrictEqual(e.trazos, [
      { t: 'path', d: 'M 22 0 A 11 11 0 0 1 11 11 H 11', color: COLORES[1], grosor: 1 },
      { t: 'path', d: 'M 33 0 A 11 11 0 0 1 22 11 H 11', color: COLORES[2], grosor: 1 },
      { t: 'path', d: 'M 11 0 V 11', color: COLORES[0], grosor: 1 },
      { t: 'circle', cx: 11, cy: 11, r: 5, grosor: 2, color: COLORES[0] },
    ])
  })

  test('lineal: cada fila es una raya y un círculo lleno; HEAD con círculo doble y hueco', () => {
    const vms = carriles([item('a', ['b'], [{ id: 'refs/heads/main', nombre: 'main', icono: 'target' }]), item('b', ['c']), item('c', [])], mapaDeColores([], { id: 'refs/heads/main', nombre: 'main', revision: 'a', color: COLOR_REF }), { id: 'refs/heads/main', nombre: 'main', revision: 'a', color: COLOR_REF })
    assert.strictEqual(vms[0]!.tipo, 'HEAD')
    assert.strictEqual(ver(vms[0]!.salida), 'b:historyItemRefColor')
    assert.deepStrictEqual(dibujarFila(vms[0]!).trazos, [
      { t: 'path', d: 'M 11 11 V 22', color: COLOR_REF, grosor: 1 },
      { t: 'circle', cx: 11, cy: 11, r: 7, grosor: 2, color: COLOR_REF },
      { t: 'circle', cx: 11, cy: 11, r: 2, grosor: 4 },
    ])
    assert.deepStrictEqual(dibujarFila(vms[1]!).trazos, [
      { t: 'path', d: 'M 11 0 V 11', color: COLOR_REF, grosor: 1 },
      { t: 'path', d: 'M 11 11 V 22', color: COLOR_REF, grosor: 1 },
      { t: 'circle', cx: 11, cy: 11, r: 5, grosor: 2, color: COLOR_REF },
    ])
    // el primero no tiene raya hacia abajo
    assert.deepStrictEqual(dibujarFila(vms[2]!).trazos.map((x) => (x.t === 'path' ? x.d : `o${x.r}`)), ['M 11 0 V 11', 'o5'])
    assert.strictEqual(dibujarFila(vms[2]!).ancho, 22)
  })

  test('un carril que se corre a la izquierda dibuja | / - / |, y dos que se juntan / -', () => {
    // a(b,c,d) · c(e) · b(e) · e(f): en la fila de e se juntan dos carriles y el de d pasa de la columna 2 a la 1
    const vms = carriles([item('a', ['b', 'c', 'd']), item('c', ['e']), item('b', ['e']), item('e', ['f']), item('d', ['f']), item('f', [])])
    assert.strictEqual(ver(vms[3]!.entrada), 'e:foreground1 e:foreground2 d:foreground3')
    assert.strictEqual(ver(vms[3]!.salida), 'f:foreground1 d:foreground3')
    assert.deepStrictEqual(dibujarFila(vms[3]!).trazos, [
      { t: 'path', d: 'M 22 0 A 11 11 0 0 1 11 11 H 11', color: COLORES[1], grosor: 1 },
      { t: 'path', d: 'M 33 0 V 6 A 5 5 0 0 1 28 11 H 27 A 5 5 0 0 0 22 16 V 22', color: COLORES[2], grosor: 1 },
      { t: 'path', d: 'M 11 0 V 11', color: COLORES[0], grosor: 1 },
      { t: 'path', d: 'M 11 11 V 22', color: COLORES[0], grosor: 1 },
      { t: 'circle', cx: 11, cy: 11, r: 5, grosor: 2, color: COLORES[0] },
    ])
    assert.strictEqual(dibujarFila(vms[3]!).ancho, 44)
  })

  test('cambios entrantes y salientes: nodos con círculo de rayas en el carril de su color', () => {
    const actual = { id: 'refs/heads/main', nombre: 'main', revision: 'a', color: COLOR_REF }
    const remota = { id: 'refs/remotes/origin/main', nombre: 'origin/main', revision: 'c', color: COLOR_REF_REMOTA }
    const vms = carriles(
      [item('a', ['b'], [{ id: 'refs/heads/main', nombre: 'main', icono: 'target' }]), item('b', ['e']), item('c', ['d'], [{ id: 'refs/remotes/origin/main', nombre: 'origin/main', icono: 'cloud' }]), item('d', ['e']), item('e', ['f'])],
      mapaDeColores([actual, remota], actual, remota), actual, remota, undefined, true, true, 'e',
    )
    assert.deepStrictEqual(vms.map((v) => v.item.id), [ID_SALIENTES, 'a', 'b', 'c', 'd', ID_ENTRANTES, 'e'])
    const s = dibujarFila(vms[0]!)
    assert.deepStrictEqual(s.trazos.slice(-3), [
      { t: 'circle', cx: 11, cy: 11, r: 7, grosor: 2, color: COLOR_REF },
      { t: 'circle', cx: 11, cy: 11, r: 5, grosor: 3 },
      { t: 'circle', cx: 11, cy: 11, r: 5, grosor: 1, color: COLOR_REF, rayas: true },
    ])
    const en = dibujarFila(vms[5]!)
    assert.strictEqual(columnaDe(vms[5]!), 1)
    assert.strictEqual(en.trazos.at(-3)!.t === 'circle' && en.trazos.at(-3)!.color, COLOR_REF_REMOTA)
    // las refs con color se ordenan y la primera va con nombre
    assert.deepStrictEqual(insignias(vms[1]!.item.refs!).map((b) => [b.refs.map((r) => r.nombre), b.conNombre]), [[['main'], true]])
  })

  test('por páginas: calcular con más commits no cambia los carriles de los que ya estaban', () => {
    const hist = [item('a', ['b', 'c']), item('c', ['d']), item('b', ['e']), item('e', ['f']), item('f', ['d']), item('d', ['g']), item('g', ['h']), item('h', [])]
    const pagina = carriles(hist.slice(0, 4))
    const todo = carriles(hist)
    pagina.forEach((vm, i) => {
      assert.strictEqual(ver(vm.entrada), ver(todo[i]!.entrada))
      assert.strictEqual(ver(vm.salida), ver(todo[i]!.salida))
    })
  })

  test('relleno al lado de los archivos: la raya del commit va más gruesa', () => {
    const r = dibujarRelleno([{ id: 'x', color: COLORES[0] }, { id: 'y', color: COLORES[1] }], 1)
    assert.strictEqual(r.ancho, 33)
    assert.deepStrictEqual(r.trazos.map((x) => x.t === 'path' && [x.d, x.grosor]), [['M 11 0 V 22', 1], ['M 22 0 V 22', 3]])
  })

  test('insignias: sin color no se muestran (scm.graph.badges = filter); con «all» se agrupan por color e ícono con su número', () => {
    const refs: RefHistoria[] = [
      { id: 'refs/heads/main', nombre: 'main', icono: 'target', color: COLOR_REF },
      { id: 'refs/remotes/origin/main', nombre: 'origin/main', icono: 'cloud', color: COLOR_REF_REMOTA },
      { id: 'refs/tags/v1', nombre: 'v1', icono: 'tag' },
      { id: 'refs/tags/v2', nombre: 'v2', icono: 'tag' },
    ]
    assert.deepStrictEqual(insignias(refs).map((b) => [b.refs.length, b.conNombre]), [[1, true], [1, false]])
    assert.deepStrictEqual(insignias(refs, true).map((b) => [b.refs.map((r) => r.nombre).join(','), b.conNombre]), [['main', true], ['origin/main', false], ['v1,v2', false]])
  })

  test('colores como variables CSS de VS Code', () => {
    assert.strictEqual(cssColor(COLORES[0]), 'var(--vscode-scmGraph-foreground1)')
    assert.strictEqual(cssColor(COLOR_REF_BASE), 'var(--vscode-scmGraph-historyItemBaseRefColor)')
  })
})

/**
 * Comparación con VS Code de verdad: grafico-vscode.json tiene lo que dibuja renderSCMHistoryItemGraph (scmHistory.ts de
 * microsoft/vscode, corrido tal cual con happy-dom) para cada fila de estas historias. El dibujo de Puzel tiene que ser igual.
 */
const I = (id: string, padres: string[], refs?: RefHistoria[]): ItemHistoria => ({ id, padres, asunto: '', mensaje: '', corto: id.padEnd(7, '0'), refs })
const CASOS: Record<string, ItemHistoria[]> = {
  lineal: [I('a', ['b']), I('b', ['c']), I('c', ['d']), I('d', [])],
  merge1: [I('a', ['b']), I('b', ['c', 'd']), I('d', ['c']), I('c', ['e']), I('e', ['f'])],
  mergeN: [I('a', ['b', 'c']), I('c', ['d']), I('b', ['e']), I('e', ['f']), I('f', ['d']), I('d', ['g'])],
  octopus: [I('a', ['b', 'c', 'd']), I('d', ['e']), I('c', ['e']), I('b', ['e']), I('e', [])],
  corre: [I('a', ['b', 'c', 'd']), I('c', ['e']), I('b', ['e']), I('e', ['f']), I('d', ['f']), I('f', [])],
  ramas: [I('a', ['b']), I('b', ['c']), I('c', ['d']), I('x', ['c']), I('y', ['d']), I('d', ['e', 'z']), I('z', ['e']), I('e', [])],
  inout: [I('a', ['b'], [{ id: 'main', nombre: 'main' }]), I('b', ['e']), I('c', ['d'], [{ id: 'origin/main', nombre: 'origin/main' }]), I('d', ['e']), I('e', ['f']), I('f', ['g'])],
}
const comoVsCode = (d: ReturnType<typeof dibujarFila>) =>
  d.trazos.map((t) => (t.t === 'path' ? `path ${t.d} ${t.color} ${t.grosor}px` : `circle ${t.cx} ${t.cy} ${t.r} ${t.grosor}px ${t.color ?? ''}${t.rayas ? ' rayas' : ''}`)).join('\n') + `\nancho ${d.ancho}px`

describe('el dibujo de cada fila es igual al de VS Code', () => {
  for (const [nombre, hs] of Object.entries(CASOS)) {
    test(nombre, () => {
      const mapa = new Map<string, ColorId>([['origin/main', COLOR_REF_REMOTA], ['main', COLOR_REF]])
      const vms = nombre === 'inout' ? carriles(hs, mapa, { id: 'main', nombre: 'main', revision: 'a' }, { id: 'origin/main', nombre: 'origin/main', revision: 'c' }, undefined, true, true, 'e') : carriles(hs)
      const esperado = (vscode.casos as Record<string, string[]>)[nombre]!
      assert.strictEqual(vms.length, esperado.length)
      vms.forEach((vm, i) => assert.strictEqual(comoVsCode(dibujarFila(vm)), esperado[i], `${nombre}, fila ${i}`))
    })
  }
})
