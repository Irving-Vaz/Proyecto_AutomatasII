import SweetAlert2 from 'sweetalert2';

const textareaPhp = document.getElementById('codigo-php');
const textareaPython = document.getElementById('codigo-python');
const btnTranspilar = document.getElementById('btn-transpilar');
const btnCopiar = document.getElementById('btn-copiar');
const btnLimpiar = document.getElementById('btn-limpiar');

const mostrarAlerta = (icono, titulo, texto) => {
    SweetAlert2.fire({
        icon: icono,
        title: titulo,
        text: texto
    });
};

const transpilarLinea = (linea) => {
    linea = linea.trim();

    if (
        linea.startsWith('<?php') ||
        linea.startsWith('?>') ||
        linea.startsWith('//') ||
        linea.startsWith('#') ||
        linea.startsWith('/*') ||
        linea.startsWith('*')
    ) {
        return '';
    }

    if (linea.endsWith(';')) {
        linea = linea.slice(0, -1).trim();
    }

    if (linea.startsWith('const ')) {
        linea = linea.replace('const ', '').trim();
    }

    if (linea.startsWith('define(')) {
        const inicio = linea.indexOf('(');
        const coma = linea.indexOf(',');
        const fin = linea.lastIndexOf(')');

        const nombre = linea.slice(inicio + 1, coma).trim();
        const valor = linea.slice(coma + 1, fin).trim();
        const nombreLimpio = nombre.slice(1, -1);

        return nombreLimpio + ' = ' + valor;
    }

    if (linea.includes('array(')) {
        const inicio = linea.indexOf('array(');
        const fin = linea.lastIndexOf(')');
        let contenido = linea.slice(inicio + 6, fin);

        if (contenido.includes('=>')) {
            contenido = contenido.split('=>').join(':');
            linea = linea.slice(0, inicio) + '{' + contenido + '}';
        } else {
            linea = linea.slice(0, inicio) + '[' + contenido + ']';
        }
    }

    if (linea.startsWith('function ')) {
        const inicio = linea.indexOf('(');
        const fin = linea.lastIndexOf(')');

        const nombre = linea.slice(9, inicio).trim();
        let parametros = linea.slice(inicio + 1, fin);
        parametros = parametros.split('$').join('');

        return 'def ' + nombre + '(' + parametros + '):';
    }


    if (linea.startsWith('elseif')) {
        linea = linea.replace('elseif', 'elif');
    }

    if (
        linea.startsWith('if') ||
        linea.startsWith('elif') ||
        linea.startsWith('while')
    ) {
        let sinParentesis = linea.split('(').join(' ');
        sinParentesis = sinParentesis.split(')').join('');
        return sinParentesis.trim() + ':';
    }

    if (linea === 'else') {
        return 'else:';
    }

    if (linea.startsWith('for')) {
        const inicioParen = linea.indexOf('(');
        const finParen = linea.lastIndexOf(')');
        const dentroFor = linea.slice(inicioParen + 1, finParen);
        const partes = dentroFor.split(';');

        const inicial = partes[0].split('=');
        const condicion = partes[1].trim();

        const variable = inicial[0].split('$').join('').trim();
        const inicio = Number(inicial[1].trim());
        let limite;

        if (condicion.includes('<=')) {
            limite = Number(condicion.split('<=')[1].trim()) + 1;
        } else {
            limite = Number(condicion.split('<')[1].trim());
        }

        return 'for ' + variable + ' in range(' + inicio + ', ' + limite + '):';
    }

    linea = linea.split('$').join('');

    linea = linea.split('true').join('True');
    linea = linea.split('false').join('False');
    linea = linea.split('null').join('None');

    linea = linea.split('&&').join(' and ');
    linea = linea.split('||').join(' or ');
    linea = linea.split(' . ').join(' + ');

    if (linea.startsWith('echo ')) {
        const contenido = linea.slice(5).trim();
        return 'print(' + contenido + ')';
    }

    return linea;
};

const validarCodigoPhp = (codigo) => {

    const lineas = codigo.split('\n');
    let llaves = 0;

    for (let i = 0; i < lineas.length; i++) {
        const linea = lineas[i].trim();
        if (linea === '') {
            continue;
        }
        if (
            linea.startsWith('<?php') ||
            linea.startsWith('?>') ||
            linea.startsWith('//') ||
            linea.startsWith('#') ||
            linea.startsWith('/*') ||
            linea.startsWith('*')
        ) {
            continue;
        }
        if (linea === '}') {
            llaves--;

            if (llaves < 0) {
                return 'Hay una llave de cierre sin abrir en la línea ' + (i + 1);
            }
            continue;
        }
        if (linea.endsWith('{')) {
            llaves++;
            continue;
        }
        if (
            linea.startsWith('if') ||
            linea.startsWith('elseif') ||
            linea.startsWith('else') ||
            linea.startsWith('while') ||
            linea.startsWith('for') ||
            linea.startsWith('function ')
        ) {
            return 'Falta una llave de apertura en la línea ' + (i + 1);
        }
        if (!linea.endsWith(';')) {
            return 'Falta un punto y coma en la línea ' + (i + 1);
        }
    }
    if (llaves > 0) {
        return 'Falta cerrar una o más llaves.';
    }

    return '';
};

const transpilarPhpAPython = (codigoPhp) => {
    const lineas = codigoPhp.split('\n');
    let codigoPython = '';
    let nivelIndentacion = 0;

    lineas.forEach((linea) => {
        linea = linea.trim();

        if (linea === '') {
            return;
        }

        if (linea === '}') {
            nivelIndentacion--;
            if (nivelIndentacion < 0) {
                nivelIndentacion = 0;
            }
            return;
        }

        const abreBloque = linea.endsWith('{');
        if (abreBloque) {
            linea = linea.slice(0, -1).trim();
        }

        const resultado = transpilarLinea(linea);
        if (resultado !== '') {
            codigoPython += '    '.repeat(nivelIndentacion) + resultado + '\n';
        }

        if (abreBloque) {
            nivelIndentacion++;
        }
    });

    return codigoPython;
};



btnTranspilar.addEventListener('click', () => {
    const codigoPhp = textareaPhp.value;
    if (codigoPhp.trim() === '') {
        mostrarAlerta('warning', 'Código vacío', 'Ingresa código PHP para realizar la conversión.');
        return;
    }
    const error = validarCodigoPhp(codigoPhp);
    if (error !== '') {
        mostrarAlerta('error', 'Error en el código PHP', error);
        return;
    }
    textareaPython.value = transpilarPhpAPython(codigoPhp);
    mostrarAlerta('success', 'Transpilación exitosa', 'El código PHP se convirtió a Python.');

});

btnCopiar.addEventListener('click', () => {
    if (textareaPython.value.trim() === '') {
        mostrarAlerta('warning', 'Sin código', 'Primero realiza una transpilación.');
        return;
    }

    navigator.clipboard.writeText(textareaPython.value).then(() => {
        mostrarAlerta('success', 'Copiado', 'El código Python se copió correctamente.');
    });
});

btnLimpiar.addEventListener('click', () => {
    if (textareaPhp.value.trim() === '' && textareaPython.value.trim() === '') {
        mostrarAlerta('warning', 'Sin contenido', 'No hay nada para borrar.');
        return;
    }

    textareaPhp.value = '';
    textareaPython.value = '';
    mostrarAlerta('success', 'Campos limpiados', 'El contenido se eliminó correctamente.');
});