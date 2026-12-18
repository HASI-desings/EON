-- Applied as migrations contract_free_trial + platform_fee_only_free_trial.
-- Companies pay ProSol only the registration fee and the platform fee on each delivered order (no monthly fee).
-- contracts.free_trial_months: the registration fee falls due that many months after signing;
-- the platform fee is owed on every order throughout, trial included. See billing_sync in the live DB.
alter table public.contracts add column if not exists free_trial_months int not null default 0 check (free_trial_months between 0 and 24);
alter table public.contracts alter column pricing_plan set default 'per_order';
