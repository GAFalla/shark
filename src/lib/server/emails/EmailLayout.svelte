<!--
@component
How the emails look in a mail app that shows HTML. Each is made from the same content as its
plain-text version (`src/lib/server/emails/compose.ts`). Mail apps show them in light colours
whatever the app's theme.
-->

<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import type { EmailContent } from './content.ts';
	import { fontStack, palette } from './palette.ts';

	// An email as HTML. Mail apps support little CSS: no stylesheets, variables or modern
	// colours, and Outlook lays out only tables. So the layout is a table, every style is on its
	// element, and the colours are the light theme's as hex (palette.ts). There are no images,
	// which some mail apps hide.

	let { content, locale }: { content: EmailContent; locale: string } = $props();

	const paragraph = `margin:0 0 16px;font-size:15px;line-height:24px;color:${palette.text};`;
</script>

<div
	lang={locale}
	style="margin:0;padding:24px 12px;background:{palette.page};font-family:{fontStack};"
>
	<table
		role="presentation"
		width="100%"
		cellpadding="0"
		cellspacing="0"
		style="border-collapse:collapse;"
	>
		<tbody>
			<tr>
				<td align="center">
					<table
						role="presentation"
						width="100%"
						cellpadding="0"
						cellspacing="0"
						style="max-width:560px;border-collapse:separate;background:{palette.card};border:1px solid {palette.border};border-radius:12px;"
					>
						<tbody>
							<tr>
								<td
									style="padding:24px 32px 0;font-size:18px;font-weight:600;color:{palette.text};"
								>
									{m.app_name()}
								</td>
							</tr>
							<tr>
								<td style="padding:24px 32px 8px;">
									<p style={paragraph}>{content.greeting}</p>
									{#each content.before as text, index (index)}
										<p style={paragraph}>{text}</p>
									{/each}
									{#if content.action}
										<table
											role="presentation"
											cellpadding="0"
											cellspacing="0"
											style="margin:8px 0 24px;"
										>
											<tbody>
												<tr>
													<td style="border-radius:8px;background:{palette.primary};">
														<a
															href={content.action.url}
															style="display:inline-block;padding:12px 20px;font-size:15px;font-weight:600;color:{palette.onPrimary};text-decoration:none;border-radius:8px;"
														>
															{content.action.label}
														</a>
													</td>
												</tr>
											</tbody>
										</table>
										<p
											style="margin:0 0 16px;font-size:13px;line-height:20px;color:{palette.muted};"
										>
											{m.email_link_fallback()}<br />
											<a
												href={content.action.url}
												style="color:{palette.primary};word-break:break-all;"
											>
												{content.action.url}
											</a>
										</p>
									{/if}
									{#each content.after ?? [] as text, index (index)}
										<p style={paragraph}>{text}</p>
									{/each}
								</td>
							</tr>
						</tbody>
					</table>
					<p style="margin:16px 0 0;font-size:12px;line-height:18px;color:{palette.muted};">
						{m.email_footer({ app: m.app_name() })}
					</p>
				</td>
			</tr>
		</tbody>
	</table>
</div>
