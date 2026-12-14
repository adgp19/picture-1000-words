import test from "node:test";
import assert from "node:assert/strict";
import { deleteAccount } from "../lib/account/delete-account.mjs";

const origin = "https://example.invalid";
const valid = { confirmation: "DELETE", expectedUserId: "self" };
const cases = [
  ["disabled",503,{disabled:true}],
  ["missing secret",503,{missingSecret:true}],
  ["foreign origin",403,{origin:"https://other.invalid"}],
  ["missing origin",403,{origin:null}],
  ["cross-site",403,{cross:true}],
  ["wrong content type",403,{type:"text/plain"}],
  ["wrong confirmation",400,{body:{...valid,confirmation:"delete"}}],
  ["extra target",400,{body:{...valid,userId:"other"}}],
  ["guest",401,{guest:true}],
  ["expired session",401,{authError:true}],
  ["changed account",409,{body:{...valid,expectedUserId:"other"}}],
  ["admin failure",500,{fail:true}],
  ["success",200,{}],
  ["signout failure after deletion",200,{signoutFail:true}],
];
for (const [name,status,o] of cases) {
  test(name,async()=>{
    const calls=[];
    const headers={"content-type":o.type||"application/json"};
    if(o.origin!==null) headers.origin=o.origin||origin;
    if(o.cross) headers["sec-fetch-site"]="cross-site";
    const response=await deleteAccount(new Request(origin+"/api/account/delete",{method:"POST",headers,body:JSON.stringify(o.body||valid)}),{
      env:{ACCOUNT_DELETION_ENABLED:o.disabled?"false":"true",SUPABASE_SERVICE_ROLE_KEY:o.missingSecret?"":"mock",NEXT_PUBLIC_SUPABASE_URL:origin},
      createClient:async()=>({auth:{getUser:async()=>({data:{user:o.guest?null:{id:"self"}},error:o.authError?new Error("expired"):null}),signOut:async()=>{if(o.signoutFail)throw Error("mock");}}}),
      createAdminClient:()=>({auth:{admin:{deleteUser:async(...args)=>{calls.push(args);return {error:o.fail?new Error("mock"):null};}}}}),
    });
    assert.equal(response.status,status);
    assert.equal(response.headers.get("cache-control"),"no-store");
    assert.deepEqual(calls,status===200||o.fail?[["self",false]]:[]);
  });
}
