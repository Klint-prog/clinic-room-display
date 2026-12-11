# Clinic Room Display

Plataforma SaaS inicial para clínicas pequenas e médias exibirem informações de salas médicas em tablets posicionados nas portas dos consultórios.

## Stack

- Frontend: Next.js + React + TypeScript + TailwindCSS
- Backend: Node.js + Express + Socket.IO
- Banco: PostgreSQL
- ORM: Prisma
- Infra: Docker Compose

## Como rodar

```bash
cp .env.example .env
```

Preencha no `.env`, no mínimo, `POSTGRES_PASSWORD` e `JWT_SECRET`. A senha do administrador vem de `ADMIN_PASSWORD` (veja abaixo). Não há senha padrão.

```bash
docker compose up -d --build
```

Depois rode o seed dentro do container backend:

```bash
docker compose exec backend npx prisma db seed
```

Acesse:

- Painel: http://localhost:3000/login
- API: http://localhost:4000/health

Credenciais do administrador:

Defina no `.env`, antes do seed:

- `ADMIN_EMAIL`: e-mail do administrador. Se ficar vazio, o seed usa `admin@clinic.local`.
- `ADMIN_PASSWORD`: senha do administrador. Não existe valor padrão.

Se `ADMIN_PASSWORD` estiver vazia na primeira execução do seed, o backend gera uma senha aleatória, grava só o hash e imprime a senha **uma única vez** no log. O container já roda o seed na subida, então a senha aparece nos logs do backend nesse momento:

```bash
docker compose logs backend
```

Anote-a ali. Uma nova execução do seed não mostra a senha de novo e não substitui uma senha já alterada.

Se o banco ainda tiver um usuário com a senha publicada pela versão anterior, o próximo seed troca essa senha. Para o e-mail de `ADMIN_EMAIL`, usa `ADMIN_PASSWORD` quando ela estiver definida. Nos outros casos, gera uma senha aleatória e a imprime uma vez no log.

## Rotas principais

- `/login`
- `/admin/dashboard`
- `/admin/doctors`
- `/admin/rooms`
- `/admin/devices`
- `/display/[deviceCode]`

Exemplo de display inicial:

```text
http://localhost:3000/display/tablet-sala-1
```

## Funcionamento

1. Cadastre médicos.
2. Cadastre salas.
3. Vincule um médico à sala.
4. Cadastre tablets/dispositivos.
5. Vincule o tablet a uma sala.
6. Abra `/display/CODIGO_DO_TABLET` no tablet.
7. Altere o status da sala no painel administrativo.
8. A tela do tablet atualiza em tempo real.

## Status de sala

- `AVAILABLE`: Disponível
- `IN_SERVICE`: Em atendimento
- `PAUSED`: Em pausa
- `CLOSED`: Encerrado
- `UNAVAILABLE`: Indisponível

## Segurança

Esta é uma versão inicial funcional. Para produção, recomenda-se:

- configurar HTTPS;
- definir `JWT_SECRET` e `ADMIN_PASSWORD` no `.env` (não há senha padrão);
- usar domínio próprio;
- restringir CORS;
- configurar backup do PostgreSQL;
- adicionar controle multi-clínica;
- criar política de retenção de logs;
- validar tamanho e extensão de uploads.

## Atualização desta versão

Esta versão inclui:

- Exclusão de tablets pela tela **Tablets**.
- Edição e exclusão/desativação de salas pela tela **Salas**.
- Tema visual refinado no painel administrativo.
- Nova página **Relatórios** com resumo operacional.
- Download de relatório em PDF pela rota `/api/reports/summary.pdf`.
- Backend ajustado para usar `node:20` baseado em Debian, evitando incompatibilidades entre Prisma, Alpine e OpenSSL.

Após atualizar, reconstrua os containers:

```bash
sudo docker compose down
sudo docker compose up -d --build
```

Se tiver alterado estrutura do banco ou quiser limpar ambiente de desenvolvimento:

```bash
sudo docker compose down -v
sudo docker compose up -d --build
```
