"""Crea o actualiza la base local cobranzas_dev (SQL Server del equipo) con el núcleo de la Plataforma y las
migraciones cb_* de Cobranzas. Idempotente: se puede correr las veces que haga falta.
Los datos reales solo viven en esta base local; el repositorio guarda solo la estructura.
Uso: python -X utf8 herramientas/migrar_local.py"""
import pathlib, re, pyodbc

AQUI = pathlib.Path(__file__).resolve().parent
PLATAFORMA = AQUI.parents[2] / 'Plataforma' / 'db' / 'migraciones' / '0001_plataforma.sql'   # se lee, no se modifica
PROPIAS = sorted((AQUI.parent / 'db' / 'migraciones').glob('cb_*.sql')) + sorted((AQUI.parent / 'db' / 'local').glob('local_*.sql'))
CONEXION = 'DRIVER={ODBC Driver 17 for SQL Server};SERVER=localhost;Trusted_Connection=yes;TrustServerCertificate=yes'
BASE = 'cobranzas_dev'


def correr(cur, ruta):
    sql = ruta.read_text(encoding='utf-8')
    for lote in re.split(r'^\s*GO\s*$', sql, flags=re.M):
        if lote.strip():
            cur.execute(lote)
    print('ok', ruta.name)


def main():
    cur = pyodbc.connect(CONEXION, autocommit=True).cursor()
    cur.execute(f"IF DB_ID('{BASE}') IS NULL CREATE DATABASE {BASE} "
                rf"ON (NAME={BASE}, FILENAME='C:\SQLData\{BASE}.mdf') LOG ON (NAME={BASE}_log, FILENAME='C:\SQLData\{BASE}_log.ldf')")
    cur.execute(f'USE {BASE}')
    correr(cur, PLATAFORMA)
    for r in PROPIAS:
        correr(cur, r)
    tablas = [t[0] for t in cur.execute("SELECT name FROM sys.tables WHERE name LIKE 'cb[_]%' ORDER BY name")]
    print(len(tablas), 'tablas cb_:', ', '.join(tablas))


if __name__ == '__main__':
    main()
