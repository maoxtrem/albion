import { getAll, put, remove, STORES, id } from '../core/database.js';

export async function getSavedOpportunities() { return (await getAll(STORES.saved_opportunities)).sort((a,b) => new Date(b.savedAt) - new Date(a.savedAt)); }
export async function saveOpportunity(opportunity) { return put(STORES.saved_opportunities, {...opportunity, id:opportunity.id || id(), savedAt:opportunity.savedAt || new Date().toISOString()}); }
export async function deleteSavedOpportunity(opportunityId) { return remove(STORES.saved_opportunities, opportunityId); }
