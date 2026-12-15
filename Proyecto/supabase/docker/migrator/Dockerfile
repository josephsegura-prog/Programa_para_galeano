FROM node:22-bookworm-slim

WORKDIR /workspace
RUN npm install --global supabase@3.5.0
COPY config.jsonc /workspace/supabase/config.jsonc
COPY migrations/ /workspace/supabase/migrations/
