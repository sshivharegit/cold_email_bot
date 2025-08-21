from slack_bolt import App
from ..config import SLACK_BOT_TOKEN, SLACK_SIGNING_SECRET


app = App(token=SLACK_BOT_TOKEN, signing_secret=SLACK_SIGNING_SECRET)


@app.event('app_mention')
def handle_mention(body, say):
    say('Cold Email Bot here! Use the API or CLI to generate emails. Slack integration coming soon.')


if __name__ == '__main__':
    # For local dev using Socket Mode or a proxy; production should use a proper web server
    app.start(port=3000)
