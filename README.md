# Manual interactivo de Lenguaje DAX

Sitio educativo autocontenido para continuar el aprendizaje de Power BI mediante práctica guiada de DAX.

## Uso

1. Abra `index.html` en un navegador moderno.
2. Descargue los cuatro archivos CSV desde la sección **Preparar el laboratorio**.
3. Importe los archivos en Power BI Desktop y siga las lecciones en orden.

No requiere servidor, instalación ni conexión a Internet. El progreso, el tema visual y el último punto visitado se guardan en el navegador.

## Estructura

- `index.html`: estructura y contenido del curso.
- `assets/css/styles.css`: diseño responsivo y estilos.
- `assets/js/app.js`: navegación, progreso, copiado de fórmulas y evaluación.
- `datasets/`: datos de práctica en formato CSV.

## Modelo sugerido

- `Productos[ProductoID]` 1 → * `Ventas[ProductoID]`
- `Clientes[ClienteID]` 1 → * `Ventas[ClienteID]`
- `Calendario[Date]` 1 → * `Ventas[Fecha]`
- `Calendario[InicioMes]` 1 → * `Metas_mensuales[Mes]`
